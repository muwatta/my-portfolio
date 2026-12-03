import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const migration = readFileSync(
  "supabase/migrations/20261440000000_academy_weekly_points_history.sql",
  "utf8",
);
const topTenLeaderboard = readFileSync(
  "supabase/migrations/20261441000000_academy_weekly_leaderboard_top_ten.sql",
  "utf8",
);
const normalizeCurrentWeek = readFileSync(
  "supabase/migrations/20261443000000_normalize_current_week_leaderboard_points.sql",
  "utf8",
);
const profile = readFileSync("src/pages/AcademyProfile.jsx", "utf8");
const academy = readFileSync("src/lib/academy.js", "utf8");

describe("weekly leaderboard and profile points", () => {
  it("starts the active week when the leaderboard is opened", () => {
    expect(migration).toMatch(
      /academy_weekly_leaderboard[\s\S]*?perform public\.academy_ensure_active_week_period\(\)/,
    );
  });

  it("limits every viewer, including administrators, to the top ten", () => {
    expect(topTenLeaderboard).toMatch(
      /where ranked\.rank <= 10\s+order by ranked\.rank/i,
    );
    expect(topTenLeaderboard).not.toMatch(/or public\.academy_is_admin\(\)/);
  });

  it("normalizes current-week awards to the points shown in the guide", () => {
    expect(normalizeCurrentWeek).toMatch(
      /source_type = 'lesson' then 5[\s\S]*?source_type = 'practice' then 2/,
    );
    expect(normalizeCurrentWeek).toMatch(
      /period\.status = 'active'[\s\S]*?period\.starts_at <= now\(\)[\s\S]*?period\.ends_at > now\(\)/,
    );
    expect(normalizeCurrentWeek).toMatch(/verification_status = 'verified'/);
  });

  it("keeps historical verified points grouped by week", () => {
    expect(migration).toMatch(/academy_student_weekly_points/);
    expect(migration).toMatch(/points\.verification_status = 'verified'/);
    expect(migration).toMatch(/period\.status = 'active'[\s\S]*?points\.id is not null/);
    expect(migration).toMatch(/sum\(points\.points\)/);
    expect(migration).toMatch(
      /p_student_id <> auth\.uid\(\)[\s\S]*?academy_is_admin\(\)/,
    );
  });

  it("loads and displays weekly and lifetime points on the learner profile", () => {
    expect(academy).toMatch(
      /export async function getAcademyStudentWeeklyPoints[\s\S]*?academy_student_weekly_points/,
    );
    expect(profile).toContain("Points earned by week");
    expect(profile).toContain("All-time");
    expect(profile).toContain("This week");
    expect(profile).toContain('weeklyPoints.filter(\n    (week) => week.status !== "active"');
    expect(profile).toContain("historicalWeeklyPoints.map((week)");
    expect(profile).toContain("weeklyPoints.find((week) => week.status === \"active\")");
  });
});
