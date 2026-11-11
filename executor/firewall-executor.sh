#!/bin/sh
# Cut the executor's egress at the host, which is the only place it can be cut.
#
# Why this is a host script and not a compose setting: the executor container has
# to be reachable, because Supabase edge functions call it over the internet. A
# container that can be reached has a route out, and the student program runs
# inside that container as a child process. Giving the student its own network
# namespace needs CAP_SYS_ADMIN, the one privilege the rest of the sandbox exists
# to withhold. So: no egress from the container's network, enforced here.
#
# Verified on this host: with a plain bridge network the container fetched
# example.com successfully, and with `--network none` the health endpoint could
# not be reached at all. Both facts are why this file exists.
#
# Install the systemd unit on the host that runs the executor. It reapplies the
# rules after Docker starts, including after a Docker daemon restart.

set -eu

# The executor's Docker network. The host firewall must use the bridge
# interface, not the Compose network name.
COMPOSE_PROJECT_NAME="${COMPOSE_PROJECT_NAME:-academy-cpp-executor}"
COMPOSE_NETWORK="${COMPOSE_NETWORK:-${COMPOSE_PROJECT_NAME}_default}"
# The port a reverse proxy connects to, on the container.
CONTAINER_PORT="${CONTAINER_PORT:-8080}"
PERSISTENT_SCRIPT="/usr/local/sbin/academy-executor-firewall"
SERVICE_NAME="academy-executor-firewall.service"

# Comments on the rules, because "DROP" without a reason is how a firewall gets
# turned off during an incident and never turned back on.
#
# Keep replies to established requests working, deny new network traffic from
# the executor, and block new connections from the executor to host services.
bridge_interface() {
  local interface
  interface="$(docker network inspect -f '{{index .Options "com.docker.network.bridge.name"}}' "$COMPOSE_NETWORK" 2>/dev/null || true)"
  if [ -z "$interface" ]; then
    interface="br-$(docker network inspect -f '{{.Id}}' "$COMPOSE_NETWORK" | cut -c1-12)"
  fi
  if [ -z "$interface" ] || ! ip link show "$interface" >/dev/null 2>&1; then
    echo "Could not resolve the Docker bridge interface for $COMPOSE_NETWORK." >&2
    exit 1
  fi
  printf '%s\n' "$interface"
}

bridge_subnet() {
  local subnet
  subnet="$(docker network inspect -f '{{(index .IPAM.Config 0).Subnet}}' "$COMPOSE_NETWORK" 2>/dev/null || true)"
  if [ -z "$subnet" ]; then
    echo "Could not resolve the Docker subnet for $COMPOSE_NETWORK." >&2
    exit 1
  fi
  printf '%s\n' "$subnet"
}

add_rule() {
  local chain="$1"
  shift
  while iptables -C "$chain" "$@" 2>/dev/null; do
    iptables -D "$chain" "$@"
  done
  iptables -I "$chain" 1 "$@"
}

add_rules() {
  local interface
  local subnet
  interface="$(bridge_interface)"
  subnet="$(bridge_subnet)"
  add_rule DOCKER-USER -o "$interface" ! -s "$subnet" -j DROP
  add_rule DOCKER-USER -i "$interface" ! -d "$subnet" -j DROP
  add_rule DOCKER-USER -o "$interface" \
    -m conntrack --ctstate ESTABLISHED,RELATED -j RETURN
  add_rule INPUT -i "$interface" -j DROP
  add_rule INPUT -i "$interface" \
    -m conntrack --ctstate ESTABLISHED,RELATED -j ACCEPT
  if ! iptables -C DOCKER-USER -i "$interface" ! -d "$subnet" -j DROP 2>/dev/null; then
    echo "Failed to verify the executor egress drop rule." >&2
    exit 1
  fi
  if ! iptables -C INPUT -i "$interface" -j DROP 2>/dev/null; then
    echo "Failed to verify the host access drop rule." >&2
    exit 1
  fi
  printf '%s\n' "$interface"
}

verify_rules() {
  local interface
  local subnet
  interface="$(bridge_interface)"
  subnet="$(bridge_subnet)"
  iptables -C DOCKER-USER -o "$interface" \
    -m conntrack --ctstate ESTABLISHED,RELATED -j RETURN
  iptables -C DOCKER-USER -i "$interface" ! -d "$subnet" -j DROP
  iptables -C DOCKER-USER -o "$interface" ! -s "$subnet" -j DROP
  iptables -C INPUT -i "$interface" \
    -m conntrack --ctstate ESTABLISHED,RELATED -j ACCEPT
  iptables -C INPUT -i "$interface" -j DROP
  echo "Verified executor egress and host access rules for $COMPOSE_NETWORK via $interface."
}

install_persistence() {
  [ "$(id -u)" -eq 0 ] || {
    echo "Run install-persistence with sudo on the executor host." >&2
    exit 1
  }
  command -v systemctl >/dev/null || {
    echo "systemd is required to persist the executor firewall rules." >&2
    exit 1
  }
  case "$COMPOSE_NETWORK" in
    ""|*[!A-Za-z0-9_.-]*)
      echo "Invalid COMPOSE_NETWORK." >&2
      exit 1
      ;;
  esac
  case "$CONTAINER_PORT" in
    ""|*[!0-9]*)
      echo "Invalid CONTAINER_PORT." >&2
      exit 1
      ;;
  esac

  install -m 0755 "$0" "$PERSISTENT_SCRIPT"
  local unit_file
  unit_file="$(mktemp)"
  trap 'rm -f "$unit_file"' EXIT HUP INT TERM
  cat > "$unit_file" <<EOF
[Unit]
Description=Persist Academy executor network isolation
Requires=docker.service
After=docker.service
PartOf=docker.service

[Service]
Type=oneshot
RemainAfterExit=yes
Environment=COMPOSE_NETWORK=$COMPOSE_NETWORK
Environment=CONTAINER_PORT=$CONTAINER_PORT
ExecStart=$PERSISTENT_SCRIPT apply

[Install]
WantedBy=multi-user.target
EOF
  install -m 0644 "$unit_file" "/etc/systemd/system/$SERVICE_NAME"
  rm -f "$unit_file"
  trap - EXIT HUP INT TERM
  systemctl daemon-reload
  systemctl enable --now "$SERVICE_NAME"
  systemctl restart "$SERVICE_NAME"
  verify_rules
}

status() {
  echo "DOCKER-USER rules:"
  iptables -S DOCKER-USER | sed 's/^/  /'
  verify_rules
}

case "${1:-apply}" in
  apply)
    interface="$(add_rules)"
    echo "Egress blocked for $COMPOSE_NETWORK via $interface."
    echo "Ingress to container port $CONTAINER_PORT still works via DOCKER-USER order."
    status
    ;;
  install-persistence)
    install_persistence
    ;;
  verify)
    verify_rules
    ;;
  remove)
    interface="$(bridge_interface)"
    subnet="$(bridge_subnet)"
    iptables -D DOCKER-USER -o "$interface" \
      -m conntrack --ctstate ESTABLISHED,RELATED -j RETURN 2>/dev/null || true
    iptables -D DOCKER-USER -i "$interface" ! -d "$subnet" \
      -j DROP 2>/dev/null || true
    iptables -D DOCKER-USER -o "$interface" ! -s "$subnet" \
      -j DROP 2>/dev/null || true
    iptables -D INPUT -i "$interface" \
      -m conntrack --ctstate ESTABLISHED,RELATED -j ACCEPT 2>/dev/null || true
    iptables -D INPUT -i "$interface" -j DROP 2>/dev/null || true
    echo "Rules removed. Egress is open again."
    ;;
  status)
    status
    ;;
  *)
    echo "usage: $0 {apply|install-persistence|verify|remove|status}" >&2
    exit 2
    ;;
esac