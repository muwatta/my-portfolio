import { useCallback, useEffect, useState } from "react";
import { useAutoRefresh } from "../../hooks/useAutoRefresh";
import {
  adminGetAcademyStudentRequests,
  adminReviewAcademyStudentRequest,
} from "../../lib/academy";
import { getAcademyPasswordProblems } from "../../lib/password";
import { friendlyError } from "../../lib/utils";

export default function AcademyStudentSignupRequests({
  heading = "Student account requests",
  scopeLabel = "Assigned school",
  onReviewed,
}) {
  const [requests, setRequests] = useState([]);
  const [requestsError, setRequestsError] = useState("");
  const [requestMessage, setRequestMessage] = useState("");
  const [requestPasswords, setRequestPasswords] = useState({});
  const [requestNotes, setRequestNotes] = useState({});
  const [reviewingRequest, setReviewingRequest] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (background = false) => {
    if (!background) setLoading(true);
    const result = await adminGetAcademyStudentRequests();
    if (result.error) {
      setRequestsError(
        friendlyError(result.error, "Pending student requests could not be loaded."),
      );
      setLoading(false);
      return;
    }
    setRequests(result.data ?? []);
    setRequestsError("");
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);
  useAutoRefresh(load);

  async function reviewStudentRequest(request, approve) {
    const password = requestPasswords[request.id] ?? "";
    if (approve && getAcademyPasswordProblems(password).length) {
      setRequestsError(
        "Set a temporary password with at least 8 characters, including uppercase, lowercase, a number, and a symbol.",
      );
      return;
    }
    if (
      !approve &&
      !window.confirm(`Reject the account request for ${request.display_name}?`)
    ) return;
    setReviewingRequest(request.id);
    setRequestsError("");
    setRequestMessage("");
    try {
      const result = await adminReviewAcademyStudentRequest({
        requestId: request.id,
        password,
        reviewNote: requestNotes[request.id] ?? "",
        approve,
      });
      if (result.error) {
        setRequestsError(
          friendlyError(result.error, "The student request could not be reviewed."),
        );
        return;
      }
      if (approve) {
        setRequestMessage(
          `${result.data.display_name} was approved. Registration number: ${result.data.registration_number}. Share the temporary password securely; it is not shown again.`,
        );
      } else {
        setRequestMessage(`${request.display_name}'s request was rejected.`);
      }
      setRequestPasswords((current) => ({ ...current, [request.id]: "" }));
      setRequestNotes((current) => ({ ...current, [request.id]: "" }));
      await load();
      await onReviewed?.();
    } catch (error) {
      setRequestsError(
        friendlyError(error, "The student request could not be reviewed."),
      );
    } finally {
      setReviewingRequest(null);
    }
  }

  return (
    <section
      aria-labelledby="pending-student-requests-heading"
      className="overflow-hidden rounded-3xl border border-amber-200 bg-white shadow-sm dark:border-amber-900 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 bg-amber-50/80 p-5 dark:bg-amber-950/20 sm:p-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-amber-800 dark:text-amber-300">
            {scopeLabel} review
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h2 id="pending-student-requests-heading" className="text-xl font-bold">
              {heading}
            </h2>
            <span className="inline-flex min-h-7 items-center rounded-full bg-amber-200 px-3 text-sm font-bold text-amber-950 dark:bg-amber-900 dark:text-amber-100">
              {requests.length} pending
            </span>
          </div>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-300">
            Approving creates a confirmed account. Choose a temporary password
            and share it privately.
          </p>
        </div>
        <button
          type="button"
          className="button-secondary"
          onClick={() => load()}
          disabled={loading}
        >
          {loading ? "Loading requests..." : "Refresh requests"}
        </button>
      </div>

      <div className="space-y-4 p-4 sm:p-6">
        {requestsError && (
          <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-200">
            {requestsError}
          </p>
        )}
        {requestMessage && (
          <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
            {requestMessage}
          </p>
        )}
        {loading && !requests.length ? (
          <p className="rounded-xl border border-dashed border-slate-300 p-5 text-sm text-slate-600 dark:border-slate-700 dark:text-slate-300">
            Loading signup requests...
          </p>
        ) : !requestsError && requests.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 p-5 text-sm text-slate-600 dark:border-slate-700 dark:text-slate-300">
            No student requests are waiting for approval.
          </p>
        ) : (
          <ul className="grid gap-4 xl:grid-cols-2">
            {requests.map((request) => {
              const school = Array.isArray(request.academy_schools)
                ? request.academy_schools[0]
                : request.academy_schools;
              const course = Array.isArray(request.academy_courses)
                ? request.academy_courses[0]
                : request.academy_courses;
              const busy = reviewingRequest === request.id;
              return (
                <li
                  key={request.id}
                  className="space-y-4 rounded-2xl border border-slate-200 p-4 dark:border-slate-700 sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="break-words text-lg font-bold">
                        {request.display_name}
                      </h3>
                      <p className="mt-1 break-all text-sm text-slate-600 dark:text-slate-300">
                        {request.email}
                      </p>
                      <p className="mt-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                        {school?.name || "Assigned school"}
                        {course?.title ? ` · ${course.title}` : " · No course selected"}
                      </p>
                    </div>
                    <time
                      className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                      dateTime={request.created_at}
                    >
                      {new Date(request.created_at).toLocaleDateString()}
                    </time>
                  </div>
                  <label className="label block">
                    Temporary password for approval
                    <input
                      className="field mt-1"
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      value={requestPasswords[request.id] ?? ""}
                      onChange={(event) =>
                        setRequestPasswords((current) => ({
                          ...current,
                          [request.id]: event.target.value,
                        }))
                      }
                      disabled={busy}
                    />
                  </label>
                  <label className="label block">
                    Rejection note (optional)
                    <textarea
                      className="field mt-1"
                      maxLength={500}
                      rows={2}
                      value={requestNotes[request.id] ?? ""}
                      onChange={(event) =>
                        setRequestNotes((current) => ({
                          ...current,
                          [request.id]: event.target.value,
                        }))
                      }
                      disabled={busy}
                    />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="button-primary"
                      onClick={() => reviewStudentRequest(request, true)}
                      disabled={busy}
                    >
                      {busy ? "Reviewing..." : "Approve and create account"}
                    </button>
                    <button
                      type="button"
                      className="button-secondary"
                      onClick={() => reviewStudentRequest(request, false)}
                      disabled={busy}
                    >
                      Reject request
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
