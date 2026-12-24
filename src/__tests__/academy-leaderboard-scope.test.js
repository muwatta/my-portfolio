import fs from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path) => fs.readFileSync(path, "utf8");

describe("scoped leaderboard client", () => {
  it("uses the scope module for labels, cache keys and focus refresh", () => {
    const module = read("src/lib/leaderboardScope.js");
    expect(module).toMatch(/get_my_leaderboard_scope/);
    expect(module).toMatch(/weekly:\$\{scopeKey\}/);
    expect(module).toMatch(/addEventListener\("focus"/);
    expect(module).toMatch(/setInterval/);
  });

  it("does not subscribe to standings realtime in the leaderboard page", () => {
    const page = read("src/pages/AcademyLeaderboard.jsx");
    expect(page).toContain("useLeaderboard");
    expect(page).not.toMatch(/postgres_changes[\s\S]*academy_leaderboard_standings/);
  });

  it("gates the admin settings screen and confirms visibility changes", () => {
    const page = read("src/pages/AcademyLeaderboardSettings.jsx");
    expect(page).toMatch(/Superadmin access is required/);
    expect(page).toMatch(/Confirm visibility change/);
    expect(page).toMatch(/gain or lose visibility/);
  });
});
