// @vitest-environment node
//
// deploy.sh and firewall-executor.sh are the only instructions a host operator
// will follow, and neither is exercised by anything else in this repository.
//
// deploy.sh in particular is unparseable unless the quoting happens to be right.
// It shipped that way once: an apostrophe inside ${PUBLIC_HOST:?...}, inside
// double quotes, opens a single-quoted string as far as bash is concerned, so the
// whole script failed to parse and would have died on the first line it reached.
// These assertions are cheap and catch that class of mistake.

import { describe, expect, it } from "vitest";
import { readFileSync, statSync } from "node:fs";
import { spawnSync } from "node:child_process";
import process from "node:process";

const read = (name) => readFileSync(`executor/${name}`, "utf8");
const deploy = read("deploy.sh");
const firewall = read("firewall-executor.sh");

describe("the deploy scripts parse", () => {
  it.skipIf(process.platform === "win32").each(["deploy.sh", "firewall-executor.sh"])(
    "%s is valid shell",
    (name) => {
      const check = spawnSync("bash", ["-n", `executor/${name}`], {
        encoding: "utf8",
      });
      expect(check.stderr, check.stderr).toBe("");
      expect(check.status).toBe(0);
    },
  );

  it.each(["deploy.sh", "firewall-executor.sh"])("%s is executable", (name) => {
    if (process.platform === "win32") {
      const indexEntry = spawnSync(
        "git",
        ["ls-files", "--stage", "--", `executor/${name}`],
        { encoding: "utf8" },
      );
      expect(indexEntry.status).toBe(0);
      expect(indexEntry.stdout).toMatch(/^100755 /);
    } else {
      expect(statSync(`executor/${name}`).mode & 0o111).toBeTruthy();
    }
  });

  it("has no apostrophe inside a parameter expansion message", () => {
    // The exact bug: bash treats a lone ' inside ${VAR:?...} as opening a single
    // quoted string, even within double quotes, and the script stops parsing.
    const expansions = [...deploy.matchAll(/\$\{[A-Z_]+:\?[^}]*\}/g)].map((m) => m[0]);
    expect(expansions.length).toBeGreaterThan(0);
    for (const expansion of expansions) {
      expect(expansion, expansion).not.toMatch(/'/);
    }
  });
});

describe("deploy.sh refuses to do anything half-finished", () => {
  const order = (needle) => deploy.indexOf(needle);

  // The call that actually configures Supabase, not the earlier mention of the
  // command inside the "not finished" message, which sits in the middle of the
  // script and made this look like the ordering was wrong when it was the test.
  const SECRETS_CALL = '( cd "$EXECUTOR_DIR/.." && npx supabase secrets set';
  const secretsCall = () => {
    const at = deploy.indexOf(SECRETS_CALL);
    expect(at, "deploy.sh does not call supabase secrets set").toBeGreaterThan(-1);
    return at;
  };

  it("checks the executor answers before it points Supabase at it", () => {
    // Otherwise Supabase is pointed at a URL that 404s or hangs, and every
    // submission comes back as a terminal grading_failed on work never attempted.
    expect(order('"http://127.0.0.1:${UPSTREAM_PORT}/health"')).toBeGreaterThan(-1);
    expect(secretsCall()).toBeGreaterThan(
      order('"http://127.0.0.1:${UPSTREAM_PORT}/health"'),
    );
  });

  it("checks a real program grades correctly before pointing Supabase at it", () => {
    expect(secretsCall()).toBeGreaterThan(order('grep -q \'"passed":true\''));
  });

  it("checks the token is actually enforced before pointing Supabase at it", () => {
    expect(secretsCall()).toBeGreaterThan(order("expected 401 for a bad token"));
  });

  it("verifies persistent egress rules before enabling grading", () => {
    expect(deploy).toMatch(/systemctl is-enabled --quiet academy-executor-firewall\.service/);
    expect(deploy).toMatch(/systemctl is-active --quiet academy-executor-firewall\.service/);
    expect(secretsCall()).toBeGreaterThan(order('"$EXECUTOR_DIR/firewall-executor.sh" verify'));
    expect(deploy).not.toMatch(/read -r FIREWALL/);
  });

  it("installs and verifies network isolation before starting the executor", () => {
    const networkCheckAt = order('if docker network inspect "$COMPOSE_NETWORK"');
    const buildAt = order('docker compose -p "$COMPOSE_PROJECT_NAME" build');
    const createAt = order('docker compose -p "$COMPOSE_PROJECT_NAME" create');
    const installExistingAt = deploy.indexOf("\n  install_firewall\n", networkCheckAt);
    const verifyExistingAt = deploy.indexOf("\n  verify_firewall\n", installExistingAt);
    const installNewAt = deploy.indexOf("\ninstall_firewall\n", createAt);
    const verifyNewAt = deploy.indexOf("\nverify_firewall\n", installNewAt);
    const startAt = order('docker compose -p "$COMPOSE_PROJECT_NAME" up -d');
    expect(installExistingAt).toBeGreaterThan(networkCheckAt);
    expect(verifyExistingAt).toBeGreaterThan(installExistingAt);
    expect(buildAt).toBeGreaterThan(verifyExistingAt);
    expect(installNewAt).toBeGreaterThan(createAt);
    expect(verifyNewAt).toBeGreaterThan(installNewAt);
    expect(startAt).toBeGreaterThan(verifyNewAt);
  });

  it("never puts the token on a command line", () => {
    // A command line lands in the shell history and in ps output for every other
    // user on the box. The token is written to executor/.env and read from it.
    expect(deploy).not.toMatch(/EXECUTOR_TOKEN=\$\{?TOKEN/);
    expect(deploy).toMatch(/openssl rand -hex 32/);
    expect(deploy).toMatch(/cut -d= -f2-/);
  });

  it("stops with nothing configured rather than half-configured", () => {
    expect(deploy).toMatch(/Nothing has been set in Supabase, which is the safe state/);
  });
});

describe("the firewall script cuts egress without cutting ingress", () => {
  it("is idempotent enough to be re-applied after a daemon restart", () => {
    expect(firewall).toMatch(/status\)/);
    expect(firewall).toMatch(/remove\)/);
    expect(firewall).toMatch(/install-persistence/);
    expect(firewall).toMatch(/COMPOSE_PROJECT_NAME:-academy-cpp-executor/);
    expect(firewall).toMatch(/COMPOSE_PROJECT_NAME}_default/);
    expect(firewall).toMatch(/PartOf=docker\.service/);
    expect(firewall).toMatch(/systemctl enable --now "\$SERVICE_NAME"/);
  });

  it("drops outbound traffic from the executor's network", () => {
    expect(firewall).toMatch(/-i "\$interface" ! -d "\$subnet" -j DROP/);
    expect(firewall).toMatch(/-o "\$interface" ! -s "\$subnet" -j DROP/);
    expect(firewall).toMatch(/iptables -I "\$chain" 1/);
    expect(firewall).toMatch(/add_rule INPUT -i "\$interface" -j DROP/);
  });

  it("verifies installed firewall rules rather than accepting an operator confirmation", () => {
    expect(firewall).toMatch(/verify_rules\(\)/);
    expect(firewall).toMatch(/iptables -C DOCKER-USER -i "\$interface" ! -d "\$subnet" -j DROP/);
    expect(firewall).toMatch(/iptables -C DOCKER-USER -o "\$interface" ! -s "\$subnet" -j DROP/);
    expect(firewall).toMatch(/iptables -C INPUT -i "\$interface" -j DROP/);
  });

  it("returns established traffic so published ports still work", () => {
    // Replies headed back to the executor are allowed, but established
    // connections initiated by the executor still hit the outbound drop.
    expect(firewall).toMatch(/add_rule DOCKER-USER -o "\$interface" \\\n\s+-m conntrack --ctstate ESTABLISHED,RELATED -j RETURN/);
    expect(firewall).not.toMatch(/add_rule DOCKER-USER -i "\$interface" \\\n\s+-m conntrack --ctstate ESTABLISHED,RELATED -j RETURN/);
    expect(firewall).toMatch(/ESTABLISHED,RELATED -j RETURN/);
  });

  it("explains why it exists, since an unexplained DROP gets disabled one day", () => {
    expect(firewall).toMatch(/CAP_SYS_ADMIN/);
    expect(firewall).toMatch(/DOCKER-USER/);
  });
});

describe("the deployment instructions match the compose file", () => {
  const compose = read("docker-compose.yml");

  it("uses the same upstream port the script probes", () => {
    expect(deploy).toMatch(/UPSTREAM_PORT="\$\{UPSTREAM_PORT:-8080\}"/);
    expect(compose).toMatch(/127\.0\.0\.1:8080:8080/);
  });

  it("publishes on loopback, and says why", () => {
    expect(compose).toMatch(/127\.0\.0\.1:8080:8080/);
    expect(deploy).toMatch(/never be published on a public interface directly/);
  });
});
