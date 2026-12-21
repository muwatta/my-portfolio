import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const bulkMigration = readFileSync(
  "supabase/migrations/20261480000000_academy_bulk_child_safety_review.sql",
  "utf8",
);
const safetyMigration = readFileSync(
  "supabase/migrations/20261479000000_academy_child_social_safety.sql",
  "utf8",
);

function functionDefinition(source, name) {
  const matches = [
    ...source.matchAll(
      new RegExp(
        `create or replace function public\\.${name}\\([\\s\\S]*?\\$\\$;`,
        "g",
      ),
    ),
  ];
  expect(matches.length, `${name} should be defined`).toBeGreaterThan(0);
  return matches.at(-1)[0];
}

describe("bulk child-safety review migration", () => {
  it("rejects callers or students outside the requested school in SQL", () => {
    const bulkReview = functionDefinition(
      bulkMigration,
      "academy_bulk_review_child_social_settings",
    );
    expect(bulkReview).toMatch(/public\.academy_is_admin\(\)/);
    expect(bulkReview).toMatch(/public\.academy_is_school_admin\(\)/);
    expect(bulkReview).toMatch(
      /school_admin\.school_id = target_school_id/,
    );
    expect(bulkReview).toMatch(/student_school_id is distinct from target_school_id/);
    expect(bulkReview).toMatch(
      /public\.academy_school_admin_can_manage_student\(\s*requested_student_id\s*\)/,
    );
    expect(bulkReview).toMatch(/rejected_ids := array_append/);
    expect(bulkReview).toMatch(/'rejected_ids', to_jsonb\(rejected_ids\)/);
  });

  it("audits the actor, time, school, student, chosen age group, and previous age group", () => {
    expect(bulkMigration).toMatch(
      /create table if not exists public\.academy_child_social_settings_audit[\s\S]*?changed_by uuid not null[\s\S]*?changed_at timestamptz not null default now\(\)[\s\S]*?previous_age_status text not null[\s\S]*?new_age_status text not null/,
    );
    const bulkReview = functionDefinition(
      bulkMigration,
      "academy_bulk_review_child_social_settings",
    );
    expect(bulkReview).toMatch(
      /previous_age_status := coalesce\([\s\S]*?'unreviewed'\s*\)/,
    );
    expect(bulkReview).toMatch(
      /insert into public\.academy_child_social_settings_audit[\s\S]*?auth\.uid\(\)[\s\S]*?previous_age_status[\s\S]*?target_age_status/,
    );
  });

  it("never creates under-13 consent or new feature approvals through bulk review", () => {
    const bulkReview = functionDefinition(
      bulkMigration,
      "academy_bulk_review_child_social_settings",
    );
    expect(bulkReview).toMatch(/guardian_consent_verified_at,[\s\S]*?else null/);
    expect(bulkReview).toMatch(/direct_messages_enabled,[\s\S]*?else false/);
    expect(bulkReview).toMatch(/live_rooms_enabled,[\s\S]*?else false/);
    expect(bulkReview).toMatch(/voice_notes_enabled,[\s\S]*?else false/);
    expect(bulkReview).toMatch(/safety_reminder_acknowledged_at,[\s\S]*?else null/);

    const featureCheck = functionDefinition(
      safetyMigration,
      "academy_child_social_feature_enabled",
    );
    expect(featureCheck).toMatch(/settings\.guardian_consent_verified_at is null/);
    expect(featureCheck).toMatch(/settings\.safety_reminder_acknowledged_at is null/);
  });

  it("allows explicit rollback to unreviewed and audits the previous state", () => {
    const bulkReview = functionDefinition(
      bulkMigration,
      "academy_bulk_review_child_social_settings",
    );
    expect(bulkReview).toMatch(
      /target_age_status not in \('unreviewed', 'under_13', '13_or_older'\)/,
    );
    expect(bulkReview).toMatch(/age_status = excluded\.age_status/);
    expect(bulkReview).toMatch(/previous_age_status,\s*new_age_status/);
  });

  it("counts unreviewed students only within the authorized school", () => {
    const countFunction = functionDefinition(
      bulkMigration,
      "academy_school_child_safety_unreviewed_count",
    );
    expect(countFunction).toMatch(/student\.school_id = target_school_id/);
    expect(countFunction).toMatch(/student\.role = 'student'/);
    expect(countFunction).toMatch(
      /coalesce\(settings\.age_status, 'unreviewed'\) = 'unreviewed'/,
    );
    expect(countFunction).toMatch(/school_admin\.school_id = target_school_id/);
  });
});
