import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const migrationPath =
  "supabase/migrations/20261479000000_academy_child_social_safety.sql";
const migration = readFileSync(migrationPath, "utf8");
const directMessages = readFileSync(
  "supabase/migrations/20261429000000_academy_direct_admin_messages.sql",
  "utf8",
);

function functionDefinition(name) {
  const matches = [
    ...migration.matchAll(
      new RegExp(
        `create or replace function public\\.${name}\\([\\s\\S]*?\\$\\$;`,
        "g",
      ),
    ),
  ];
  expect(matches.length, `${name} should be defined`).toBeGreaterThan(0);
  return matches.at(-1)[0];
}

describe("child social safety authorization", () => {
  it("keeps settings private and does not expose the internal feature check", () => {
    expect(migration).toMatch(
      /alter table public\.academy_child_social_settings enable row level security/,
    );
    expect(migration).toMatch(
      /revoke all on public\.academy_child_social_settings from anon, authenticated/,
    );
    expect(migration).toMatch(
      /revoke execute on function public\.academy_child_social_feature_enabled\(uuid, text\)\s+from public, anon, authenticated/,
    );
  });

  it("fails closed for unreviewed children and requires consent, feature approval, and reminder acknowledgment", () => {
    const featureCheck = functionDefinition(
      "academy_child_social_feature_enabled",
    );
    expect(featureCheck).toMatch(/settings\.age_status = '13_or_older' then true/);
    expect(featureCheck).toMatch(/settings\.age_status <> 'under_13'/);
    expect(featureCheck).toMatch(/settings\.guardian_consent_verified_at is null/);
    expect(featureCheck).toMatch(/settings\.safety_reminder_acknowledged_at is null/);
    expect(featureCheck).toMatch(/settings\.direct_messages_enabled/);
    expect(featureCheck).toMatch(/settings\.live_rooms_enabled/);
    expect(featureCheck).toMatch(/settings\.voice_notes_enabled/);
  });

  it("limits age and consent changes to the primary admin or assigned school admin", () => {
    const updateSettings = functionDefinition(
      "academy_update_child_social_settings",
    );
    expect(updateSettings).toMatch(/public\.academy_is_admin\(\)/);
    expect(updateSettings).toMatch(
      /public\.academy_school_admin_can_manage_student\(target_student_id\)/,
    );
    expect(updateSettings).toMatch(/guardian_consent_verified_by/);
    expect(updateSettings).toMatch(/guardian_consent_verified_at/);
    expect(updateSettings).toMatch(/Verify guardian consent before enabling social features/);
  });

  it("gates direct messages for both participants in server authorization", () => {
    const canMessage = functionDefinition("academy_can_direct_message");
    expect(canMessage).toMatch(
      /academy_child_social_feature_enabled\(\s*sender\.id,\s*'direct_messages'\s*\)/,
    );
    expect(canMessage).toMatch(
      /academy_child_social_feature_enabled\(\s*recipient\.id,\s*'direct_messages'\s*\)/,
    );
    expect(migration).toMatch(
      /if caller_role = 'student'[\s\S]*academy_child_social_feature_enabled\(\s*auth\.uid\(\),\s*'direct_messages'\s*\)[\s\S]*then\s+return;/,
    );
    expect(directMessages).toMatch(
      /create policy academy_direct_messages_authorized_send[\s\S]*academy_can_direct_message\(recipient_id\)/,
    );
  });

  it("gates live room access, realtime presence/signaling, and voice-note storage and posting", () => {
    const roomAccess = functionDefinition("academy_can_access_live_room");
    expect(roomAccess).toMatch(
      /academy_child_social_feature_enabled\(auth\.uid\(\), 'live_rooms'\)/,
    );
    expect(migration).toMatch(
      /create policy academy_live_room_realtime_select[\s\S]*realtime\.topic\(\)[\s\S]*academy_can_access_live_room/,
    );
    expect(migration).toMatch(
      /create policy academy_live_room_realtime_insert[\s\S]*realtime\.topic\(\)[\s\S]*academy_can_access_live_room/,
    );
    expect(migration).toMatch(
      /create policy academy_voice_notes_self_insert[\s\S]*academy_can_use_voice_notes\(\)/,
    );
    expect(functionDefinition("academy_enforce_child_voice_note_settings")).toMatch(
      /academy_child_social_feature_enabled\(\s*new\.sender_id,\s*'voice_notes'\s*\)/,
    );
  });

  it("lets a student acknowledge the reminder only after an administrator enables a child feature", () => {
    const acknowledge = functionDefinition(
      "academy_acknowledge_child_social_safety",
    );
    expect(acknowledge).toMatch(/student_id = auth\.uid\(\)/);
    expect(acknowledge).toMatch(/age_status = 'under_13'/);
    expect(acknowledge).toMatch(/guardian_consent_verified_at is not null/);
    expect(acknowledge).toMatch(/safety_reminder_acknowledged_at = now\(\)/);
  });
});
