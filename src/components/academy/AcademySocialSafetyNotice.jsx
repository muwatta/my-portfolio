export default function AcademySocialSafetyNotice({
  feature,
  safety,
}) {
  const { status, loading, error, acknowledging, acknowledge } = safety;
  if (loading) {
    return (
      <p role="status" className="rounded-xl bg-slate-100 p-4 text-sm dark:bg-slate-900">
        Checking account safety settings...
      </p>
    );
  }
  if (error || !status) {
    return (
      <p role="alert" className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
        {error || "Account safety settings could not be loaded. This feature is unavailable until they can be checked."}
      </p>
    );
  }
  if (status.age_status === "not_applicable" || status.age_status === "13_or_older") {
    return null;
  }
  if (status.age_status === "unreviewed") {
    return (
      <p role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
        Social features are unavailable until your school administrator reviews your account safety settings. Contact your school administrator if you have questions.
      </p>
    );
  }
  if (!status.guardian_consent_verified) {
    return (
      <p role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
        Social features are unavailable until your school administrator verifies guardian consent. Contact your school administrator if you have questions.
      </p>
    );
  }

  const featureEnabled = {
    direct_messages: status.direct_messages_enabled,
    live_rooms: status.live_rooms_enabled,
    voice_notes: status.voice_notes_enabled && status.live_rooms_enabled,
  }[feature];
  if (!featureEnabled) {
    return (
      <p role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
        This feature is turned off by your school administrator. Contact your school administrator if you have questions.
      </p>
    );
  }

  const reminder = (
    <p className="text-sm leading-6">
      Keep conversations classroom-focused. Do not share your address, phone
      number, passwords, or other private information. If anything makes you
      uncomfortable, tell a trusted adult.
    </p>
  );
  if (!status.safety_reminder_acknowledged) {
    return (
      <section className="space-y-3 rounded-xl border border-cyan-300 bg-cyan-50 p-4 text-cyan-950 dark:border-cyan-800 dark:bg-cyan-950/40 dark:text-cyan-100">
        <h2 className="font-bold">Before using Academy social features</h2>
        {reminder}
        <button
          type="button"
          className="button-primary"
          onClick={acknowledge}
          disabled={acknowledging}
        >
          {acknowledging ? "Saving..." : "I understand"}
        </button>
        {error && <p role="alert" className="text-sm">{error}</p>}
      </section>
    );
  }

  return (
    <aside className="rounded-xl border border-cyan-200 bg-cyan-50 p-4 text-cyan-950 dark:border-cyan-900 dark:bg-cyan-950/30 dark:text-cyan-100">
      {reminder}
    </aside>
  );
}
