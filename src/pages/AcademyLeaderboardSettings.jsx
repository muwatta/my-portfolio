import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useAcademyAuth } from "../hooks/useAcademyAuth";

export default function AcademyLeaderboardSettings() {
  const { isAdmin } = useAcademyAuth();
  const [data, setData] = useState({
    platform: [],
    schools: [],
    regions: [],
    unassigned_students: [],
    audit: [],
  });
  const [search, setSearch] = useState("");
  const [confirm, setConfirm] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data: result, error: requestError } =
      await supabase.rpc("get_leaderboard_admin_settings");
    if (requestError) {
      setError(requestError.message);
      return;
    }
    setData(result?.error ? {
      platform: [],
      schools: [],
      regions: [],
      unassigned_students: [],
      audit: [],
    } : result);
  }, []);

  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin, load]);

  async function runConfirmed(action) {
    if (!supabase) return;
    setBusy(true);
    setError("");
    const { error: requestError } = await action();
    setBusy(false);
    setConfirm(null);
    if (requestError) {
      setError(requestError.message);
      return;
    }
    await load();
  }

  function platformMode(mode) {
    const changes = data.schools
      .filter((school) => school.effective_mode !== mode)
      .map((school) => ({
        name: school.name,
        from: school.effective_mode,
        to: mode,
      }));
    setConfirm({
      title: "Change platform leaderboard visibility",
      detail: changes.length
        ? changes.map((change) =>
            `${change.name}: ${change.from} -> ${change.to}`
          ).join("; ")
        : "No schools change visibility.",
      action: () => supabase.rpc("set_leaderboard_mode", {
        scope_type: "platform",
        school_id: null,
        mode,
      }),
    });
  }

  function schoolMode(school, mode) {
    setConfirm({
      title: `Change ${school.name} leaderboard visibility`,
      detail: `${school.name}: ${school.effective_mode} -> ${mode}. Students in this school gain or lose visibility exactly according to ${mode} scope.`,
      action: () => supabase.rpc("set_leaderboard_mode", {
        scope_type: "school",
        school_id: school.id,
        mode,
      }),
    });
  }

  async function setRegion(schoolId, regionId) {
    setBusy(true);
    setError("");
    const { error: requestError } = await supabase.rpc("set_school_region", {
      p_school_id: schoolId,
      p_region_id: regionId || null,
    });
    setBusy(false);
    if (requestError) setError(requestError.message);
    else await load();
  }

  async function assignStudent(studentId, schoolId) {
    if (!schoolId) return;
    setBusy(true);
    setError("");
    const { error: requestError } = await supabase.rpc(
      "academy_admin_set_student_school",
      { target_student_id: studentId, target_school_id: schoolId },
    );
    setBusy(false);
    if (requestError) setError(requestError.message);
    else await load();
  }

  const filteredSchools = data.schools.filter((school) =>
    `${school.name} ${school.code}`.toLowerCase().includes(search.toLowerCase()),
  );
  const platformModeValue =
    data.platform?.[0]?.visibility_mode ?? "school";

  if (!isAdmin) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">
        Superadmin access is required.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-cyan-700">
          Visibility control
        </p>
        <h1 className="mt-1 text-2xl font-bold">Leaderboard scope settings</h1>
      </header>

      {error && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          {error}
        </p>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="font-bold">Platform default</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {["school", "region", "global"].map((mode) => (
            <button
              key={mode}
              type="button"
              disabled={busy}
              onClick={() => platformMode(mode)}
              className={platformModeValue === mode ? "button-primary" : "button-secondary"}
            >
              {mode[0].toUpperCase() + mode.slice(1)}
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-bold">Schools and overrides</h2>
          <input
            className="field max-w-xs"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search schools"
            aria-label="Search schools"
          />
        </div>
        <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
          {filteredSchools.map((school) => (
            <div key={school.id} className="grid gap-3 py-4 md:grid-cols-[1fr_auto_auto] md:items-center">
              <div>
                <p className="font-bold">{school.name}</p>
                <p className="text-xs text-slate-500">
                  Effective: {school.effective_mode}
                  {school.override_mode ? ` · Override: ${school.override_mode}` : " · Platform default"}
                </p>
              </div>
              <select
                className="field"
                value={school.region_id ?? ""}
                onChange={(event) => setRegion(school.id, event.target.value)}
                aria-label={`Region for ${school.name}`}
                disabled={busy}
              >
                <option value="">No region</option>
                {data.regions.map((region) => (
                  <option key={region.id} value={region.id}>
                    {region.name}
                  </option>
                ))}
              </select>
              <select
                className="field"
                value={school.override_mode ?? ""}
                onChange={(event) => {
                  if (!event.target.value) {
                    setConfirm({
                      title: `Clear ${school.name} override`,
                      detail: `${school.name}: override removed; visibility falls back to the platform default.`,
                      action: () => supabase.rpc("clear_school_override", {
                        p_school_id: school.id,
                      }),
                    });
                  } else {
                    schoolMode(school, event.target.value);
                  }
                }}
                aria-label={`Leaderboard override for ${school.name}`}
                disabled={busy}
              >
                <option value="">Platform default</option>
                <option value="school">School</option>
                <option value="region">Region</option>
                <option value="global">Global</option>
              </select>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="font-bold">Assign students without a school</h2>
        {data.unassigned_students.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">No unassigned students.</p>
        ) : (
          <div className="mt-3 space-y-3">
            {data.unassigned_students.map((student) => (
              <div key={student.id} className="flex flex-wrap items-center gap-2">
                <span className="text-sm">{student.display_name || "Unnamed student"}</span>
                <select
                  className="field"
                  defaultValue=""
                  onChange={(event) => assignStudent(student.id, event.target.value)}
                  disabled={busy}
                  aria-label={`Assign ${student.display_name || "student"} to a school`}
                >
                  <option value="">Choose school</option>
                  {data.schools.map((school) => (
                    <option key={school.id} value={school.id}>
                      {school.name}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="font-bold">Last 50 leaderboard setting changes</h2>
        <div className="mt-3 max-h-80 overflow-auto">
          {data.audit.map((entry) => (
            <p key={entry.id} className="border-b border-slate-100 py-2 text-xs dark:border-slate-800">
              {new Date(entry.changed_at).toLocaleString()} · {entry.scope_type}
              {entry.school_id ? ` · ${entry.school_id}` : ""}
              {entry.old_visibility_mode ? ` · ${entry.old_visibility_mode} -> ` : " · "}
              {entry.new_visibility_mode}
            </p>
          ))}
        </div>
      </section>

      {confirm && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl dark:bg-slate-900">
            <h2 className="font-bold">{confirm.title}</h2>
            <p className="mt-3 whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-300">
              {confirm.detail}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" className="button-secondary" onClick={() => setConfirm(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="button-primary"
                disabled={busy}
                onClick={() => runConfirmed(confirm.action)}
              >
                Confirm visibility change
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
