import { supabase } from "./supabase";

const unavailable = () => ({
  data: null,
  error: new Error("Academy is not configured."),
});

export async function getMyAcademyChildSocialSafety() {
  if (!supabase) return unavailable();
  const { data, error } = await supabase.rpc("academy_my_child_social_safety");
  return { data, error };
}

export async function acknowledgeAcademyChildSocialSafety() {
  if (!supabase) return unavailable();
  const { data, error } = await supabase.rpc(
    "academy_acknowledge_child_social_safety",
  );
  return { data, error };
}

export async function getAcademyChildSocialSettings(studentId) {
  if (!supabase) return unavailable();
  if (!studentId) {
    return { data: null, error: new Error("Choose a student account.") };
  }
  const { data, error } = await supabase.rpc(
    "academy_get_child_social_settings",
    { target_student_id: studentId },
  );
  return { data, error };
}

export async function updateAcademyChildSocialSettings(studentId, settings) {
  if (!supabase) return unavailable();
  if (!studentId) {
    return { data: null, error: new Error("Choose a student account.") };
  }
  const { data, error } = await supabase.rpc(
    "academy_update_child_social_settings",
    {
      target_student_id: studentId,
      target_age_status: settings.age_status,
      guardian_consent_verified: settings.guardian_consent_verified,
      direct_messages_enabled: settings.direct_messages_enabled,
      live_rooms_enabled: settings.live_rooms_enabled,
      voice_notes_enabled: settings.voice_notes_enabled,
    },
  );
  return { data, error };
}
