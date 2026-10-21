import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const migration = readFileSync(
  "supabase/migrations/20261434000000_academy_leaderboard_points_rls.sql",
  "utf8",
);

describe("leaderboard point records are protected by row-level security", () => {
  it("enables RLS on the table and limits reads to the owner and staff", () => {
    expect(migration).toMatch(
      /alter table public\.academy_leaderboard_points enable row level security/i,
    );
    expect(migration).toMatch(
      /for select to authenticated[\s\S]*?student_id = auth\.uid\(\)[\s\S]*?academy_is_teacher\(\)[\s\S]*?academy_is_admin\(\)/,
    );
  });

  it("removes direct write access from authenticated users", () => {
    expect(migration).toMatch(
      /revoke insert, update, delete[\s\S]*?academy_leaderboard_points from authenticated/i,
    );
    expect(migration).toMatch(
      /grant select[\s\S]*?academy_leaderboard_points to authenticated/i,
    );
  });

  it("allows only admins and teachers to manage point rows via policy", () => {
    expect(migration).toMatch(
      /for all to authenticated[\s\S]*?using \(public\.academy_is_teacher\(\) or public\.academy_is_admin\(\)\)[\s\S]*?with check \(public\.academy_is_teacher\(\) or public\.academy_is_admin\(\)\)/,
    );
  });
});
