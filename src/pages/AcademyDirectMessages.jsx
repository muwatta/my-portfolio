import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useAcademyAuth } from "../hooks/useAcademyAuth";
import {
  getAcademyDirectMessageContacts,
  getAcademyDirectMessages,
  markAcademyDirectMessagesRead,
  sendAcademyDirectMessage,
} from "../lib/academyDirectMessages";
import { supabase } from "../lib/supabase";
import { friendlyError } from "../lib/utils";

const MAX_BODY = 2000;

export default function AcademyDirectMessages() {
  const { user, isAdmin, isSchoolAdmin, isStudent } = useAcademyAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [contacts, setContacts] = useState([]);
  const [selectedId, setSelectedId] = useState(searchParams.get("with") || "");
  const [messages, setMessages] = useState([]);
  const [mobileContactsOpen, setMobileContactsOpen] = useState(
    () => !searchParams.get("with"),
  );
  const [draft, setDraft] = useState("");
  const [state, setState] = useState("loading");
  const [threadState, setThreadState] = useState("idle");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);
  const selectedContact = contacts.find(
    (contact) => contact.contact_id === selectedId,
  );

  const loadContacts = useCallback(async () => {
    const result = await getAcademyDirectMessageContacts();
    if (result.error) {
      setError(friendlyError(result.error, "Your message inbox could not be loaded."));
      setContacts([]);
      setState("error");
      return [];
    }
    const nextContacts = result.data ?? [];
    setContacts(nextContacts);
    setState("ready");
    return nextContacts;
  }, []);

  useEffect(() => {
    let cancelled = false;
    setState("loading");
    setError("");
    getAcademyDirectMessageContacts().then((result) => {
      if (cancelled) return;
      if (result.error) {
        setContacts([]);
        setState("error");
        setError(
          friendlyError(result.error, "Your message inbox could not be loaded."),
        );
        return;
      }
      const nextContacts = result.data ?? [];
      const requestedContactId = searchParams.get("with");
      setContacts(nextContacts);
      setSelectedId(
        nextContacts.some((contact) => contact.contact_id === requestedContactId)
          ? requestedContactId
          : nextContacts[0]?.contact_id || "",
      );
      setState("ready");
    });
    return () => {
      cancelled = true;
    };
  }, [user?.id, searchParams]);

  useEffect(() => {
    if (!user?.id || !selectedId) {
      setMessages([]);
      setThreadState("idle");
      return undefined;
    }
    let cancelled = false;
    setThreadState("loading");
    setError("");
    getAcademyDirectMessages(user.id, selectedId).then(async (result) => {
      if (cancelled) return;
      if (result.error) {
        setMessages([]);
        setThreadState("error");
        setError(friendlyError(result.error, "This conversation could not be loaded."));
        return;
      }
      const nextMessages = result.data ?? [];
      const unreadIds = nextMessages
        .filter((message) => message.recipient_id === user.id && !message.read_at)
        .map((message) => message.id);
      if (unreadIds.length) {
        const readResult = await markAcademyDirectMessagesRead(user.id, unreadIds);
        if (readResult.error && !cancelled) {
          setError(friendlyError(readResult.error, "Messages could not be marked as read."));
        }
      }
      if (cancelled) return;
      setMessages(
        nextMessages.map((message) =>
          unreadIds.includes(message.id)
            ? { ...message, read_at: new Date().toISOString() }
            : message,
        ),
      );
      setThreadState("ready");
      if (unreadIds.length) {
        setContacts((current) =>
          current.map((contact) =>
            contact.contact_id === selectedId
              ? { ...contact, unread_count: 0 }
              : contact,
          ),
        );
      }
    });
    return () => {
      cancelled = true;
    };
  }, [user?.id, selectedId]);

  useEffect(() => {
    if (!supabase || !user?.id) return undefined;
    const channel = supabase
      .channel(`academy-direct-messages:${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "academy_direct_messages",
        },
        (payload) => {
          const row = payload.new ?? payload.old;
          if (
            !row ||
            ![row.sender_id, row.recipient_id].includes(selectedId)
          ) {
            if (row && [row.sender_id, row.recipient_id].includes(user.id)) {
              loadContacts();
            }
            return;
          }
          if (payload.eventType === "INSERT") {
            setMessages((current) =>
              current.some((message) => message.id === row.id)
                ? current
                : [...current, row].slice(-200),
            );
            if (row.recipient_id === user.id) {
              markAcademyDirectMessagesRead(user.id, [row.id]).then(() => {
                setMessages((current) =>
                  current.map((message) =>
                    message.id === row.id
                      ? { ...message, read_at: new Date().toISOString() }
                      : message,
                  ),
                );
              });
            }
            loadContacts();
          } else if (payload.eventType === "UPDATE") {
            setMessages((current) =>
              current.map((message) =>
                message.id === row.id ? { ...message, ...row } : message,
              ),
            );
          }
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadContacts, selectedId, user?.id]);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [messages.length]);

  function selectContact(contactId) {
    setSelectedId(contactId);
    setMobileContactsOpen(false);
    setSearchParams({ with: contactId });
  }

  async function send(event) {
    event.preventDefault();
    const body = draft.trim();
    if (!body || !selectedContact || sending) return;
    if (body.length > MAX_BODY) {
      setError(`Keep messages under ${MAX_BODY} characters.`);
      return;
    }
    setSending(true);
    setError("");
    const result = await sendAcademyDirectMessage(
      user.id,
      selectedContact.contact_id,
      body,
    );
    setSending(false);
    if (result.error) {
      setError(
        friendlyError(result.error, "Your message could not be sent."),
      );
      return;
    }
    setMessages((current) =>
      current.some((message) => message.id === result.data.id)
        ? current
        : [...current, result.data].slice(-200),
    );
    setDraft("");
    loadContacts();
  }

  const title = isStudent
    ? "Message your Academy administrators"
    : "Direct message inbox";

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-cyan-600 dark:text-cyan-300">
          {isStudent ? "Student support" : isAdmin || isSchoolAdmin ? "Admin inbox" : "Academy"}
        </p>
        <h1 className="mt-2 text-3xl font-bold">{title}</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          {isStudent
            ? "Contact the superadmin or an administrator assigned to your school. Your messages are private to you and that administrator."
            : "Choose a student to start or continue a private conversation. School administrators only see students in their own school."}
        </p>
      </header>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
        >
          {error}
        </p>
      )}

      <div className="grid min-h-[28rem] min-w-0 gap-4 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <aside
          className={`${mobileContactsOpen ? "block" : "hidden"} min-w-0 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900 lg:block`}
        >
          <h2 className="px-2 py-2 text-sm font-bold">Conversations</h2>
          {state === "loading" ? (
            <p className="p-2 text-sm text-slate-500">Loading contacts...</p>
          ) : contacts.length === 0 ? (
            <p className="p-2 text-sm leading-6 text-slate-500">
              {isStudent
                ? "No administrator contacts are available yet. You can message the superadmin once the account is set up."
                : isSchoolAdmin
                  ? "No students are available in your assigned school."
                  : "No Academy students are available."}
            </p>
          ) : (
            <ul className="space-y-1">
              {contacts.map((contact) => (
                <li key={contact.contact_id}>
                  <button
                    type="button"
                    className={`w-full rounded-xl px-3 py-3 text-left ${selectedId === contact.contact_id ? "bg-cyan-50 text-cyan-950 dark:bg-cyan-950/40 dark:text-cyan-100" : "hover:bg-slate-50 dark:hover:bg-slate-800"}`}
                    aria-pressed={selectedId === contact.contact_id}
                    onClick={() => selectContact(contact.contact_id)}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate font-semibold">
                        {contact.display_name || contact.email || "Academy member"}
                      </span>
                      {Number(contact.unread_count) > 0 && (
                        <span className="rounded-full bg-cyan-600 px-2 py-0.5 text-xs font-bold text-white">
                          {contact.unread_count}
                        </span>
                      )}
                    </span>
                    <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">
                      {contact.is_superadmin
                        ? "Superadmin"
                        : contact.school_name || (isStudent ? "School administrator" : "Student")}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <section
          className={`${mobileContactsOpen ? "hidden" : "flex"} min-h-[28rem] min-w-0 flex-col rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:flex`}
        >
          {selectedContact ? (
            <>
              <header className="flex min-w-0 items-center gap-3 border-b border-slate-200 px-3 py-3 dark:border-slate-800 sm:px-4">
                <button
                  type="button"
                  aria-label="Back to conversations"
                  className="min-h-11 shrink-0 rounded-lg px-2 text-sm font-semibold text-cyan-700 hover:bg-cyan-50 lg:hidden dark:text-cyan-300 dark:hover:bg-slate-800"
                  onClick={() => setMobileContactsOpen(true)}
                >
                  Back
                </button>
                <div className="min-w-0">
                  <h2 className="break-words font-bold">
                    {selectedContact.display_name || selectedContact.email || "Academy member"}
                  </h2>
                  <p className="break-words text-xs text-slate-500 dark:text-slate-400">
                    {selectedContact.is_superadmin
                      ? "Superadmin"
                      : selectedContact.school_name || "School administrator"}
                  </p>
                </div>
              </header>
              <div className="min-h-40 min-w-0 flex-1 space-y-3 overflow-y-auto p-3 sm:p-4">
                {threadState === "loading" ? (
                  <p className="text-sm text-slate-500">Loading messages...</p>
                ) : threadState === "error" ? null : messages.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No messages yet. Start the conversation.
                  </p>
                ) : (
                  messages.map((message) => (
                    <article
                      key={message.id}
                      className={`max-w-[85%] break-words rounded-2xl px-3 py-2 text-sm ${message.sender_id === user.id ? "ml-auto bg-cyan-600 text-white" : "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100"}`}
                    >
                      <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{message.body}</p>
                      <time
                        className={`mt-1 block break-words text-[11px] ${message.sender_id === user.id ? "text-cyan-100" : "text-slate-500 dark:text-slate-400"}`}
                        dateTime={message.created_at}
                      >
                        {new Date(message.created_at).toLocaleString()}
                      </time>
                    </article>
                  ))
                )}
                <div ref={endRef} />
              </div>
              <form
                className="flex min-w-0 items-end gap-2 border-t border-slate-200 p-3 dark:border-slate-800"
                onSubmit={send}
              >
                <label className="min-w-0 flex-1">
                  <span className="sr-only">Message</span>
                  <textarea
                    className="field min-h-11 resize-y"
                    rows={2}
                    value={draft}
                    maxLength={MAX_BODY}
                    disabled={sending}
                    placeholder="Write a private message"
                    onChange={(event) => setDraft(event.target.value)}
                  />
                </label>
                <button
                  className="button-primary shrink-0"
                  type="submit"
                  disabled={sending || !draft.trim()}
                >
                  {sending ? "Sending..." : "Send"}
                </button>
              </form>
              <p className="px-4 pb-3 text-xs text-slate-500">
                Messages are limited to {MAX_BODY} characters.
              </p>
            </>
          ) : (
            <p className="m-auto p-6 text-center text-sm text-slate-500">
              {state === "error"
                ? "Contacts could not be loaded."
                : isStudent
                  ? "Choose an administrator to begin a private conversation."
                  : "Choose a student to begin a private conversation."}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
