import { useCallback, useEffect, useMemo, useState } from "react";
import {
  bulkReviewAcademyChildSocialSettings,
  getAcademySchoolChildSafetyUnreviewedCount,
} from "../../lib/academyChildSafety";
import { friendlyError } from "../../lib/utils";

const ageGroups = [
  ["unreviewed", "Needs review (unreviewed)"],
  ["under_13", "Under 13"],
  ["13_or_older", "13 or older"],
];

export default function AcademyBulkChildSafetyReview({
  schoolId,
  students,
  courses,
  onApplied,
}) {
  const [courseId, setCourseId] = useState("all");
  const [selectedIds, setSelectedIds] = useState([]);
  const [ageStatus, setAgeStatus] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [unreviewedCount, setUnreviewedCount] = useState(null);
  const [loadingCount, setLoadingCount] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const refreshUnreviewedCount = useCallback(async () => {
    if (!schoolId) {
      setUnreviewedCount(null);
      setLoadingCount(false);
      return;
    }
    setLoadingCount(true);
    try {
      const result =
        await getAcademySchoolChildSafetyUnreviewedCount(schoolId);
      if (result.error) {
        setError(
          friendlyError(
            result.error,
            "The number of students awaiting review could not be loaded.",
          ),
        );
        setUnreviewedCount(null);
      } else {
        setError("");
        setUnreviewedCount(Number(result.data));
      }
    } catch (countError) {
      setError(
        friendlyError(
          countError,
          "The number of students awaiting review could not be loaded.",
        ),
      );
      setUnreviewedCount(null);
    } finally {
      setLoadingCount(false);
    }
  }, [schoolId]);

  useEffect(() => {
    refreshUnreviewedCount();
  }, [refreshUnreviewedCount]);

  const filteredStudents = useMemo(
    () =>
      students.filter((student) => {
        if (courseId === "all") return true;
        if (courseId === "unassigned") return !student.current_course_id;
        return student.current_course_id === courseId;
      }),
    [courseId, students],
  );
  const selectedStudents = useMemo(() => {
    const selected = new Set(selectedIds);
    return students.filter((student) => selected.has(student.id));
  }, [selectedIds, students]);
  const filteredIds = filteredStudents.map((student) => student.id);
  const allFilteredSelected =
    filteredIds.length > 0 &&
    filteredIds.every((studentId) => selectedIds.includes(studentId));

  function changeCourse(event) {
    setCourseId(event.target.value);
    setSelectedIds([]);
    setConfirming(false);
    setMessage("");
    setError("");
  }

  function toggleStudent(studentId) {
    setSelectedIds((current) =>
      current.includes(studentId)
        ? current.filter((id) => id !== studentId)
        : [...current, studentId],
    );
    setMessage("");
    setError("");
  }

  function toggleFilteredStudents() {
    setSelectedIds(allFilteredSelected ? [] : filteredIds);
    setMessage("");
    setError("");
  }

  function beginConfirmation() {
    if (!ageStatus || selectedStudents.length === 0) return;
    setError("");
    setMessage("");
    setConfirming(true);
  }

  async function confirmReview() {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const result = await bulkReviewAcademyChildSocialSettings(
        schoolId,
        selectedStudents.map((student) => student.id),
        ageStatus,
      );
      if (result.error) {
        setError(
          friendlyError(
            result.error,
            "The selected student safety settings could not be updated.",
          ),
        );
        return;
      }

      const updatedCount = Number(result.data?.updated_count ?? 0);
      const rejectedIds = result.data?.rejected_ids ?? [];
      setMessage(
        rejectedIds.length
          ? `${updatedCount} student(s) updated. ${rejectedIds.length} student(s) were rejected by the school-scope check.`
          : `${updatedCount} student(s) updated.`,
      );
      setSelectedIds([]);
      setAgeStatus("");
      setConfirming(false);
      await refreshUnreviewedCount();
      await onApplied?.();
    } catch (reviewError) {
      setError(
        friendlyError(
          reviewError,
          "The selected student safety settings could not be updated.",
        ),
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section
      aria-labelledby="bulk-child-safety-heading"
      className="space-y-4 rounded-2xl border border-amber-200 bg-amber-50/60 p-4 dark:border-amber-900 dark:bg-amber-950/20 sm:p-5"
    >
      <div>
        <h2 id="bulk-child-safety-heading" className="text-lg font-bold">
          Bulk student age review
        </h2>
        <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">
          Choose a course to narrow the list. Age group is an access control:
          selecting 13 or older makes students eligible for social features
          under current Academy rules. Bulk review never verifies guardian
          consent or grants new under-13 permissions.
        </p>
        <p role="status" className="mt-2 text-sm font-semibold">
          {loadingCount
            ? "Checking students awaiting review..."
            : unreviewedCount === null
              ? "The number of students awaiting review is unavailable."
              : `${unreviewedCount} student(s) remain unreviewed.`}
        </p>
      </div>

      {confirming ? (
        <section
          aria-labelledby="bulk-review-confirm-title"
          className="space-y-4 rounded-xl border border-amber-300 bg-white p-4 dark:border-amber-800 dark:bg-slate-900"
        >
          <div>
            <h3 id="bulk-review-confirm-title" className="font-bold">
              Confirm age-group review
            </h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              You are setting {selectedStudents.length} student(s) to{" "}
              <strong>
                {ageGroups.find(([value]) => value === ageStatus)?.[1]}
              </strong>
              . Verify the list before continuing.
            </p>
            {ageStatus === "13_or_older" && (
              <p className="mt-3 rounded-lg border border-amber-300 bg-amber-100 p-3 text-sm leading-6 text-amber-950 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100">
                Under current Academy rules, students marked 13 or older are
                eligible for direct messages, live classrooms, and voice notes
                without under-13 consent settings. Confirm this age review is
                accurate for every listed student.
              </p>
            )}
            {ageStatus === "under_13" && (
              <p className="mt-3 rounded-lg border border-amber-300 bg-amber-100 p-3 text-sm leading-6 text-amber-950 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100">
                This action does not record guardian consent or grant new
                feature access. Existing approvals are preserved only for
                students already marked under 13; new under-13 reviews remain
                restricted until the individual consent and feature review is
                completed.
              </p>
            )}
            {ageStatus === "unreviewed" && (
              <p className="mt-3 rounded-lg border border-amber-300 bg-amber-100 p-3 text-sm leading-6 text-amber-950 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100">
                Returning students to unreviewed clears stored consent and
                social-feature approvals, so those features become restricted.
              </p>
            )}
          </div>
          <ul className="max-h-64 space-y-2 overflow-y-auto rounded-lg bg-slate-50 p-3 text-sm dark:bg-slate-950">
            {selectedStudents.map((student) => (
              <li key={student.id} className="break-words">
                {student.display_name || "Unnamed student"}
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              className="button-primary"
              onClick={confirmReview}
              disabled={saving}
            >
              {saving ? "Updating students..." : "Confirm age review"}
            </button>
            <button
              type="button"
              className="button-secondary"
              onClick={() => setConfirming(false)}
              disabled={saving}
            >
              Back to selection
            </button>
          </div>
        </section>
      ) : (
        <div className="space-y-4">
          <label className="label block">
            Filter students by course
            <select
              className="field mt-1"
              value={courseId}
              onChange={changeCourse}
            >
              <option value="all">All courses</option>
              <option value="unassigned">No course assigned</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.title}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-3 text-sm font-semibold">
            <input
              type="checkbox"
              checked={allFilteredSelected}
              onChange={toggleFilteredStudents}
              disabled={!filteredIds.length}
            />
            Select all {filteredStudents.length} student(s) in this filter
          </label>

          <div className="max-h-72 space-y-2 overflow-y-auto rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            {filteredStudents.length ? (
              filteredStudents.map((student) => (
                <label
                  key={student.id}
                  className="flex min-w-0 items-start gap-3 rounded-lg p-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(student.id)}
                    onChange={() => toggleStudent(student.id)}
                  />
                  <span className="min-w-0 break-words">
                    {student.display_name || "Unnamed student"}
                    {student.course_title ? (
                      <span className="block text-xs text-slate-500">
                        {student.course_title}
                      </span>
                    ) : null}
                  </span>
                </label>
              ))
            ) : (
              <p className="text-sm text-slate-500">
                No students match this course filter.
              </p>
            )}
          </div>

          <label className="label block">
            Explicitly choose an age group
            <select
              className="field mt-1"
              value={ageStatus}
              onChange={(event) => setAgeStatus(event.target.value)}
              required
            >
              <option value="">Choose age group</option>
              {ageGroups.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          {ageStatus === "under_13" && (
            <p className="rounded-lg border border-amber-300 bg-amber-100 p-3 text-sm leading-6 text-amber-950 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100">
              This review will not record guardian consent or grant new
              permissions. New under-13 reviews remain restricted until the
              existing individual consent and feature approval process is
              completed.
            </p>
          )}
          {ageStatus === "13_or_older" && (
            <p className="rounded-lg border border-amber-300 bg-amber-100 p-3 text-sm leading-6 text-amber-950 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100">
              Under current Academy rules, 13-or-older students are eligible
              for direct messages, live classrooms, and voice notes without
              under-13 consent settings. Verify before selecting this group.
            </p>
          )}
          <button
            type="button"
            className="button-primary"
            onClick={beginConfirmation}
            disabled={!selectedIds.length || !ageStatus}
          >
            Review selected students
          </button>
        </div>
      )}

      {error && (
        <div>
          <p role="alert" className="text-sm text-red-700 dark:text-red-300">
            {error}
          </p>
          {unreviewedCount === null && (
            <button
              type="button"
              className="button-secondary mt-2"
              onClick={refreshUnreviewedCount}
              disabled={loadingCount}
            >
              Retry unreviewed count
            </button>
          )}
        </div>
      )}
      {message && (
        <p role="status" className="text-sm text-emerald-800 dark:text-emerald-300">
          {message}
        </p>
      )}
    </section>
  );
}
