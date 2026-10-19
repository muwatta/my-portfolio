import { supabase } from "./supabase";

const unavailable = (data) => ({
  data,
  error: new Error("Academy is not configured."),
  configured: false,
});

export async function getAcademyDirectMessageContacts() {
  if (!supabase) return unavailable([]);
  const { data, error } = await supabase.rpc(
    "academy_direct_message_contacts",
  );
  return { data: data ?? [], error, configured: true };
}

export async function getAcademyDirectMessages(userId, contactId) {
  if (!supabase) return unavailable([]);
  if (!userId || !contactId) {
    return { data: [], error: new Error("Choose a message contact."), configured: true };
  }
  const { data, error } = await supabase
    .from("academy_direct_messages")
    .select("id, sender_id, recipient_id, body, read_at, created_at")
    .or(
      `and(sender_id.eq.${userId},recipient_id.eq.${contactId}),and(sender_id.eq.${contactId},recipient_id.eq.${userId})`,
    )
    .order("created_at", { ascending: true })
    .limit(200);
  return { data: data ?? [], error, configured: true };
}

export async function sendAcademyDirectMessage(userId, contactId, body) {
  if (!supabase) return unavailable(null);
  const { data, error } = await supabase
    .from("academy_direct_messages")
    .insert({
      sender_id: userId,
      recipient_id: contactId,
      body: body.trim(),
    })
    .select("id, sender_id, recipient_id, body, read_at, created_at")
    .single();
  return { data, error, configured: true };
}

export async function markAcademyDirectMessagesRead(userId, messageIds) {
  if (!supabase) return unavailable(null);
  if (!userId || !messageIds?.length) {
    return { data: null, error: null, configured: true };
  }
  const { error } = await supabase
    .from("academy_direct_messages")
    .update({ read_at: new Date().toISOString() })
    .in("id", messageIds)
    .eq("recipient_id", userId)
    .is("read_at", null);
  return { data: null, error, configured: true };
}
