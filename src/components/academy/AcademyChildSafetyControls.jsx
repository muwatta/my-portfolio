import { useEffect, useState } from "react";
import {
  getAcademyChildSocialSettings,
  updateAcademyChildSocialSettings,
} from "../../lib/academyChildSafety";
import { friendlyError } from "../../lib/utils";

const emptySettings = {
  age_status: "unreviewed",
  guardian_consent_verified_at: null,
  guardian_consent_verified_by: null,
  direct_messages_enabled: false,
  live_rooms_enabled: false,
  voice_notes_enabled: false,
};

export default function AcademyChildSafetyControls({ studentId }) {
  const [open, setOpen] = useState(false);

  return (
    <section className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-800">
      <button
        type="button"
        className="text-sm font-bold text-cyan-800 underline underline-offset-4 dark:text-cyan-300"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        {open ? "Hide safety settings" : "Safety and consent settings"}
      </button>
      {open && <ChildSafetySettingsForm studentId={studentId} />}
    </section>
  );
}

function ChildSafetySettingsForm({ studentId }) {
  const [settings, setSettings] = useState(emptySettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loadFailed, setLoadFailed] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadFailed(false);
    getAcademyChildSocialSettings(studentId).then((result) => {
      if (!active) return;
      if (result.error) {
        setLoadFailed(true);
        setError(
          friendlyError(result.error, "Safety settings could not be loaded."),
        );
      } else {
        setSettings({ ...emptySettings, ...result.data });
        setError("");
      }
      setLoading(false);
    }).catch((loadError) => {
      if (!active) return;
      setLoadFailed(true);
      setError(
        friendlyError(loadError, "Safety settings could not be loaded."),
      );
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [loadAttempt, studentId]);

  const update = (key, value) =>
    setSettings((current) => ({ ...current, [key]: value }));

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const result = await updateAcademyChildSocialSettings(studentId, {
        age_status: settings.age_status,
        guardian_consent_verified:
          settings.age_status === "under_13" &&
          Boolean(settings.guardian_consent_verified_at),
        direct_messages_enabled: settings.direct_messages_enabled,
        live_rooms_enabled: settings.live_rooms_enabled,
        voice_notes_enabled: settings.voice_notes_enabled,
      });
      if (result.error) {
        setError(
          friendlyError(result.error, "Safety settings could not be saved."),
        );
        return;
      }
      setSettings({ ...emptySettings, ...result.data });
      setMessage("Safety settings saved.");
    } catch (saveError) {
      setError(
        friendlyError(saveError, "Safety settings could not be saved."),
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p role="status" className="mt-3 text-sm text-slate-500">Loading safety settings...</p>;
  }
  if (loadFailed) {
    return (
      <div className="mt-3 space-y-3">
        <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>
        <button
          type="button"
          className="button-secondary"
          onClick={() => setLoadAttempt((current) => current + 1)}
        >
          Retry loading settings
        </button>
      </div>
    );
  }

  const isUnder13 = settings.age_status === "under_13";
  const consentVerified = Boolean(settings.guardian_consent_verified_at);

  return (
    <form className="mt-4 space-y-4" onSubmit={save}>
      <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">
        Record only the age group and the result of your external guardian-consent
        review. Do not upload identity documents or enter a birth date here.
      </p>
      <label className="label block">
        Account age review
        <select
          className="field mt-1"
          value={settings.age_status}
          onChange={(event) => {
            const ageStatus = event.target.value;
            update("age_status", ageStatus);
            if (ageStatus !== "under_13") {
              update("guardian_consent_verified_at", null);
              update("direct_messages_enabled", false);
              update("live_rooms_enabled", false);
              update("voice_notes_enabled", false);
            } else {
              update("guardian_consent_verified_at", null);
            }
          }}
        >
          <option value="unreviewed">Needs review</option>
          <option value="under_13">Under 13</option>
          <option value="13_or_older">13 or older</option>
        </select>
      </label>

      {settings.age_status === "13_or_older" && (
        <p className="rounded-lg bg-slate-100 p-3 text-sm leading-6 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
          This records only that the account is not under 13; it does not
          determine whether the learner is an adult under local law.
        </p>
      )}

      {isUnder13 && (
        <>
          <label className="flex items-start gap-3 text-sm leading-6">
            <input
              type="checkbox"
              className="mt-1"
              checked={consentVerified}
              onChange={(event) => {
                update(
                  "guardian_consent_verified_at",
                  event.target.checked ? "pending" : null,
                );
                if (!event.target.checked) {
                  update("direct_messages_enabled", false);
                  update("live_rooms_enabled", false);
                  update("voice_notes_enabled", false);
                }
              }}
            />
            <span>
              I verified that guardian consent is recorded through the approved
              external process.
            </span>
          </label>
          <fieldset
            disabled={!consentVerified}
            className="space-y-3 rounded-xl border border-slate-200 p-3 disabled:opacity-60 dark:border-slate-700"
          >
            <legend className="px-1 text-sm font-bold">Student social features</legend>
            {[
              ["direct_messages_enabled", "Direct messages"],
              ["live_rooms_enabled", "Live classroom participation and chat"],
              ["voice_notes_enabled", "Voice notes"],
            ].map(([key, label]) => (
              <label key={key} className="flex items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={Boolean(settings[key])}
                  disabled={
                    !consentVerified ||
                    (key === "voice_notes_enabled" &&
                      !settings.live_rooms_enabled)
                  }
                  onChange={(event) => {
                    update(key, event.target.checked);
                    if (key === "live_rooms_enabled" && !event.target.checked) {
                      update("voice_notes_enabled", false);
                    }
                  }}
                />
                {label}
              </label>
            ))}
          </fieldset>
        </>
      )}

      {settings.guardian_consent_verified_at &&
        settings.guardian_consent_verified_at !== "pending" && (
          <p className="text-xs text-slate-500">
            Guardian consent verification recorded{" "}
            {new Date(settings.guardian_consent_verified_at).toLocaleString()}.
          </p>
        )}
      {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
      {message && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-300">{message}</p>}
      <button className="button-secondary" type="submit" disabled={saving}>
        {saving ? "Saving..." : "Save safety settings"}
      </button>
    </form>
  );
}
