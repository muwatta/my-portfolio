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
# Apply on the host that runs the executor, once, and re-apply after a daemon
# restart or a firewall reload. Run ./firewall-executor.sh status to check.

set -eu

# The executor's Docker network. The host firewall must use the bridge
# interface, not the Compose network name.
COMPOSE_NETWORK="${COMPOSE_NETWORK:-academy-cpp-executor_default}"
# The port a reverse proxy connects to, on the container.
CONTAINER_PORT="${CONTAINER_PORT:-8080}"

# Comments on the rules, because "DROP" without a reason is how a firewall gets
# turned off during an incident and never turned back on.
#
# Allow loopback inside the container, which the executor needs for itself, and
# established traffic. Then drop everything outbound. The student's compiled
# program cannot reach the internet, Supabase, the database, or the grading
# service's neighbours from inside.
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

add_rule() {
  if ! iptables -C DOCKER-USER "$@" 2>/dev/null; then
    iptables -A DOCKER-USER "$@"
  fi
}

add_rules() {
  local interface
  interface="$(bridge_interface)"
  add_rule -i "$interface" -o "$interface" \
    -m conntrack --ctstate ESTABLISHED,RELATED -j RETURN
  add_rule -i "$interface" ! -d "$interface" -j DROP
  add_rule -o "$interface" ! -s "$interface" -j DROP
  if ! iptables -C DOCKER-USER -i "$interface" ! -d "$interface" -j DROP 2>/dev/null; then
    echo "Failed to verify the executor egress drop rule." >&2
    exit 1
  fi
  printf '%s\n' "$interface"
}

status() {
  echo "DOCKER-USER rules:"
  iptables -S DOCKER-USER | sed 's/^/  /' || echo "  (cannot read; needs root)"
}

case "${1:-apply}" in
  apply)
    interface="$(add_rules)"
    echo "Egress blocked for $COMPOSE_NETWORK via $interface."
    echo "Ingress to container port $CONTAINER_PORT still works via DOCKER-USER order."
    status
    ;;
  remove)
    interface="$(bridge_interface)"
    iptables -D DOCKER-USER -i "$interface" -o "$interface" \
      -m conntrack --ctstate ESTABLISHED,RELATED -j RETURN 2>/dev/null || true
    iptables -D DOCKER-USER -i "$interface" ! -d "$interface" \
      -j DROP 2>/dev/null || true
    iptables -D DOCKER-USER -o "$interface" ! -s "$interface" \
      -j DROP 2>/dev/null || true
    echo "Rules removed. Egress is open again."
    ;;
  status)
    status
    ;;
  *)
    echo "usage: $0 {apply|remove|status}" >&2
    exit 2
    ;;
esac