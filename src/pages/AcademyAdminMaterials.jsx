import { useEffect, useRef, useState } from "react";
import {
  deleteAcademyMaterial,
  getAcademyAdminMaterials,
  getAcademyMaterialUrl,
  replaceAcademyMaterialFile,
  saveAcademyMaterial,
  uploadAcademyMaterial,
  validateAcademyMaterialFile,
} from "../lib/academy";
import { friendlyError } from "../lib/utils";
import AcademyBookCover from "../components/academy/AcademyBookCover";

const emptyMaterial = {
  id: "",
  course_id: "",
  lesson_id: "",
  title: "",
  storage_path: "",
  mime_type: "application/pdf",
  file_size_bytes: 0,
  published: true,
};

function formatBytes(bytes) {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let value = Number(bytes);
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(unit === 0 ? 0 : 1)} ${units[unit]}`;
}

export default function AcademyAdminMaterials() {
  const [data, setData] = useState({ courses: [], lessons: [], materials: [] });
  const [form, setForm] = useState(emptyMaterial);
  const [lessonSearch, setLessonSearch] = useState("");
  const [materialSearch, setMaterialSearch] = useState("");
  const [materialFilter, setMaterialFilter] = useState("all");
  const [file, setFile] = useState(null);
  const [replaceTarget, setReplaceTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [state, setState] = useState("loading");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [publishingId, setPublishingId] = useState("");
  const uploadRef = useRef(null);
  const replaceRef = useRef(null);

  async function load() {
    try {
      const result = await getAcademyAdminMaterials();
      setData(result.data ?? { courses: [], lessons: [], materials: [] });
      setState(result.error ? "error" : "ready");
      if (result.error) {
        setError(friendlyError(result.error, "Course materials could not be loaded."));
      }
    } catch (thrown) {
      setData({ courses: [], lessons: [], materials: [] });
      setState("error");
      setError(friendlyError(thrown, "Course materials could not be loaded."));
    }
  }

  useEffect(() => {
    load();
  }, []);

  function updateField(event) {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
      ...(name === "course_id" ? { lesson_id: "" } : {}),
    }));
    if (name === "course_id") setLessonSearch("");
  }

  function resetForm() {
    setForm(emptyMaterial);
    setLessonSearch("");
    setFile(null);
    if (uploadRef.current) uploadRef.current.value = "";
  }

  // Save metadata only. Used when editing an existing material without touching
  // its file, so the file is never needlessly re-uploaded.
  async function submit(event) {
    event.preventDefault();
    setMessage("");
    setError("");
    setBusy(true);
    try {
      if (!file) {
        const { error: saveError } = await saveAcademyMaterial(form);
        if (saveError) {
          setError(friendlyError(saveError, "Material could not be saved."));
          return;
        }
        setMessage("Material details saved.");
        resetForm();
        await load();
        return;
      }

      const result = await uploadAcademyMaterial({
        file,
        course_id: form.course_id,
        lesson_id: form.lesson_id,
        title: form.title,
        published: form.published,
      });
      if (result.error) {
        setError(friendlyError(result.error, "The file could not be uploaded."));
        return;
      }
      setMessage("Material uploaded.");
      resetForm();
      await load();
    } catch (thrown) {
      setError(
        friendlyError(thrown, file ? "The file could not be uploaded." : "Material could not be saved."),
      );
    } finally {
      setBusy(false);
    }
  }

  function editMaterial(material) {
    setMessage("");
    setError("");
    setForm({
      id: material.id,
      course_id: material.course_id || "",
      lesson_id: material.lesson_id || "",
      title: material.title,
      storage_path: material.storage_path,
      mime_type: material.mime_type,
      file_size_bytes: material.file_size_bytes,
      published: material.published,
    });
    setFile(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function submitReplacement(event) {
    event.preventDefault();
    if (!replaceTarget || !file) return;
    setMessage("");
    setError("");
    setBusy(true);
    try {
      const result = await replaceAcademyMaterialFile(replaceTarget.id, file);
      setReplaceTarget(null);
      setFile(null);
      if (replaceRef.current) replaceRef.current.value = "";
      if (result.error) {
        setError(friendlyError(result.error, "The file could not be replaced."));
        return;
      }
      setMessage("File replaced. The material kept its original link.");
      await load();
    } catch (thrown) {
      setError(friendlyError(thrown, "The file could not be replaced."));
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setMessage("");
    setError("");
    setBusy(true);
    const result = await deleteAcademyMaterial(deleteTarget.id);
    setBusy(false);
    setDeleteTarget(null);
    if (result.error) {
      setError(friendlyError(result.error, "The material could not be deleted."));
      return;
    }
    setMessage("Material deleted.");
    await load();
  }

  async function togglePublished(material) {
    setError("");
    setMessage("");
    setPublishingId(material.id);
    try {
      const result = await saveAcademyMaterial({
        ...material,
        published: !material.published,
      });
      if (result.error) {
        setError(
          friendlyError(
            result.error,
            `The book could not be ${material.published ? "unpublished" : "published"}.`,
          ),
        );
        return;
      }
      setMessage(
        `${material.title} ${material.published ? "unpublished" : "published"} successfully.`,
      );
      await load();
    } catch (thrown) {
      setError(
        friendlyError(
          thrown,
          `The book could not be ${material.published ? "unpublished" : "published"}.`,
        ),
      );
    } finally {
      setPublishingId("");
    }
  }

  function chooseFile(event) {
    const chosen = event.target.files?.[0] ?? null;
    setError("");
    if (!chosen) {
      setFile(null);
      return;
    }
    const check = validateAcademyMaterialFile(chosen);
    if (!check.valid) {
      setError(check.error);
      event.target.value = "";
      setFile(null);
      return;
    }
    setFile(chosen);
    if (!form.title) {
      setForm((current) => ({
        ...current,
        title: chosen.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "),
        mime_type: chosen.type || "application/pdf",
        file_size_bytes: chosen.size,
      }));
    }
  }

  const replacementCheck = file ? validateAcademyMaterialFile(file) : null;
  const courseLessons = data.lessons.filter((lesson) => {
    const belongsToCourse =
      form.course_id &&
      lesson.academy_weeks?.course_id === form.course_id;
    return belongsToCourse;
  });
  const filteredLessons = courseLessons.filter((lesson) => {
    return (
      lesson.title.toLocaleLowerCase().includes(lessonSearch.trim().toLocaleLowerCase())
    );
  });
  const visibleMaterials = data.materials.filter((material) => {
    const matchesFilter =
      materialFilter === "all" ||
      (materialFilter === "published" && material.published) ||
      (materialFilter === "drafts" && !material.published);
    const query = materialSearch.trim().toLocaleLowerCase();
    const matchesSearch =
      !query ||
      [
        material.title,
        material.original_filename,
        material.academy_courses?.title,
        material.academy_lessons?.title,
      ]
        .filter(Boolean)
        .some((value) => value.toLocaleLowerCase().includes(query));
    return matchesFilter && matchesSearch;
  });
  const publishedCount = data.materials.filter((material) => material.published).length;
  const draftCount = data.materials.length - publishedCount;

  return (
    <div className="mx-auto max-w-6xl space-y-8 pb-8">
      <header className="overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-white via-slate-50 to-cyan-50 p-6 text-slate-900 shadow-lg sm:p-8 dark:border-slate-800 dark:from-slate-950 dark:via-slate-900 dark:to-cyan-950 dark:text-white">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-cyan-800 dark:text-cyan-300">
              Academy bookshelf
            </p>
            <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
              Publish course books
            </h1>
            <p className="mt-3 text-sm leading-6 text-slate-700 sm:text-base dark:text-slate-300">
              Add a book to a course, publish it for learners, and manage your
              catalogue from one place. Replacing a file keeps the existing
              student link.
            </p>
          </div>
          <div className="grid min-w-52 grid-cols-2 gap-3">
            <div className="rounded-2xl border border-slate-200 bg-white/80 p-4 dark:border-white/10 dark:bg-white/5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300">
                Published
              </p>
              <p className="mt-2 text-3xl font-extrabold">{publishedCount}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white/80 p-4 dark:border-white/10 dark:bg-white/5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300">
                Drafts
              </p>
              <p className="mt-2 text-3xl font-extrabold">{draftCount}</p>
            </div>
          </div>
        </div>
      </header>

      {message && (
        <p className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-sm font-semibold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
          {message}
        </p>
      )}
      {error && (
        <p className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-sm font-semibold text-rose-900 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
          {error}
        </p>
      )}

      <form
        className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
        onSubmit={submit}
      >
        <div className="border-b border-slate-200 px-5 py-5 dark:border-slate-800 sm:px-7">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-cyan-700 dark:text-cyan-300">
            {form.id ? "Update your catalogue" : "New library item"}
          </p>
          <h2 className="mt-1 text-xl font-extrabold sm:text-2xl">
            {form.id ? `Editing: ${form.title}` : "Add a book to the library"}
          </h2>
        </div>
        <div className="grid gap-8 p-5 sm:p-7 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="label">
                Course
                <select
                  className="field mt-1"
                  name="course_id"
                  value={form.course_id}
                  onChange={updateField}
                >
                  <option value="">General Academy resource</option>
                  {data.courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.title}
                    </option>
                  ))}
                </select>
                <span className="mt-1 block text-xs font-normal text-slate-500">
                  Choose a course to make this book easy for its learners to find.
                </span>
              </label>
              <label className="label">
                Lesson
                <select
                  className="field mt-1"
                  name="lesson_id"
                  value={form.lesson_id}
                  onChange={updateField}
                  disabled={!form.course_id}
                >
                  <option value="">
                    {form.course_id
                      ? "Course-wide book (no specific lesson)"
                      : "Choose a course first"}
                  </option>
                  {filteredLessons.map((lesson) => (
                    <option key={lesson.id} value={lesson.id}>
                      {lesson.title}
                    </option>
                  ))}
                </select>
                {form.course_id && (
                  <span className="mt-1 block text-xs font-normal text-slate-500">
                    {courseLessons.length} lessons in the selected course.
                  </span>
                )}
              </label>
            </div>
            {form.course_id && courseLessons.length > 8 && (
              <label className="label block">
                Find a lesson
                <input
                  className="field mt-1"
                  type="search"
                  value={lessonSearch}
                  onChange={(event) => setLessonSearch(event.target.value)}
                  placeholder="Search lesson titles"
                />
              </label>
            )}
            <label className="label block">
              Book title
              <input
                className="field mt-1"
                name="title"
                value={form.title}
                onChange={updateField}
                placeholder="e.g. Python for Young Innovators"
                required
              />
            </label>
            <label className="label block">
              Book file
              <input
                ref={uploadRef}
                className="field mt-1"
                type="file"
                accept=".pdf,.docx,.txt,.md,.png,.jpg,.jpeg,.zip"
                onChange={chooseFile}
              />
              <span className="mt-1 block text-xs font-normal text-slate-500">
                PDF, Word, text, image or zip, up to 25 MB.
                {form.id &&
                  " Leave empty to save the details without changing the file."}
              </span>
            </label>
            {file && !replaceTarget && (
              <p className="rounded-xl border border-cyan-200 bg-cyan-50 px-4 py-3 text-sm text-cyan-950 dark:border-cyan-900 dark:bg-cyan-950/40 dark:text-cyan-100">
                Selected file: <strong>{file.name}</strong> · {formatBytes(file.size)}
              </p>
            )}
          </div>

          <aside className="flex flex-col rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-950/50">
            <p className="text-sm font-bold">Publishing</p>
            <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">
              Published books appear in the learner bookshelf. Drafts stay
              private until you publish them.
            </p>
            <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm dark:border-slate-700 dark:bg-slate-900">
              <input
                className="mt-1"
                name="published"
                type="checkbox"
                checked={form.published}
                onChange={updateField}
              />
              <span>
                <span className="block font-bold">Publish after upload</span>
                <span className="mt-1 block text-xs font-normal text-slate-500">
                  {form.published
                    ? "Learners can open this book as soon as it is saved."
                    : "Save this book as a draft for now."}
                </span>
              </span>
            </label>
            <div className="mt-auto flex flex-col gap-3 pt-6 sm:flex-row lg:flex-col">
              <button
                className="button-primary w-full justify-center"
                type="submit"
                disabled={busy}
              >
                {busy
                  ? "Working..."
                  : form.id
                    ? "Save book details"
                    : form.published
                      ? "Upload and publish book"
                      : "Save book as draft"}
              </button>
              {form.id && (
                <button
                  className="button-secondary w-full justify-center"
                  type="button"
                  onClick={resetForm}
                >
                  Cancel edit
                </button>
              )}
            </div>
          </aside>
        </div>
      </form>

      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-bold uppercase tracking-wide text-cyan-700 dark:text-cyan-300">
              Manage your catalogue
            </p>
            <h2 className="mt-1 text-2xl font-extrabold">Your bookshelf</h2>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">
          <label className="sr-only" htmlFor="book-search">
            Search books
          </label>
          <input
            id="book-search"
            className="field"
            type="search"
            value={materialSearch}
            onChange={(event) => setMaterialSearch(event.target.value)}
            placeholder="Search by title, course, lesson, or file"
          />
          <label className="sr-only" htmlFor="book-status-filter">
            Filter books by status
          </label>
          <select
            id="book-status-filter"
            className="field"
            value={materialFilter}
            onChange={(event) => setMaterialFilter(event.target.value)}
          >
            <option value="all">All books ({data.materials.length})</option>
            <option value="published">Published ({publishedCount})</option>
            <option value="drafts">Drafts ({draftCount})</option>
          </select>
        </div>
        {state === "ready" && data.materials.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900">
            <p className="font-bold">Your bookshelf is ready for its first book</p>
            <p className="mt-1 text-sm text-slate-500">
              Upload a course book above to make it available to your learners.
            </p>
          </div>
        )}
        {state === "ready" && data.materials.length > 0 && visibleMaterials.length === 0 && (
          <p className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            No books match those filters. Try another search or status.
          </p>
        )}
        {visibleMaterials.map((material) => (
          <div
            key={material.id}
            className="grid gap-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-[132px_minmax(0,1fr)] sm:p-5 lg:grid-cols-[150px_minmax(0,1fr)_auto] lg:items-center"
          >
            <AcademyBookCover
              title={material.title}
              subtitle={material.academy_courses?.title || "General Academy resource"}
              compact
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-cyan-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-cyan-800 dark:bg-cyan-950/50 dark:text-cyan-200">
                  {material.academy_courses?.title || "General resource"}
                </span>
                <span
                  className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${material.published ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200" : "bg-amber-50 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200"}`}
                >
                  {material.published ? "Published" : "Draft"}
                </span>
              </div>
              <h3 className="mt-3 text-lg font-extrabold leading-snug">
                {material.title}
              </h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                {material.academy_lessons?.title || "Available across the course"}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                <span>
                  {Number(material.download_count ?? 0)}{" "}
                  {Number(material.download_count ?? 0) === 1 ? "download" : "downloads"}
                </span>
                <span>{formatBytes(material.file_size_bytes)}</span>
                {material.replaced_at && <span>File updated</span>}
              </div>
              <p className="mt-1 truncate text-xs text-slate-400">
                {material.original_filename || material.storage_path}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-1 lg:max-w-64 lg:justify-end">
              <button
                className={`button-primary min-w-28 justify-center text-xs ${material.published ? "bg-slate-800 hover:bg-slate-700" : ""}`}
                type="button"
                disabled={busy || publishingId === material.id}
                onClick={() => togglePublished(material)}
              >
                {publishingId === material.id
                  ? "Saving..."
                  : material.published
                    ? "Unpublish"
                    : "Publish now"}
              </button>
              <a
                className="button-secondary text-xs"
                href="#"
                onClick={async (event) => {
                  event.preventDefault();
                  try {
                    const { data: signed, error: urlError } =
                      await getAcademyMaterialUrl(material);
                    if (urlError || !signed?.url) {
                      setError(
                        friendlyError(urlError, "The file could not be opened."),
                      );
                      return;
                    }
                    window.open(signed.url, "_blank", "noopener");
                  } catch (thrown) {
                    setError(
                      friendlyError(thrown, "The file could not be opened."),
                    );
                  }
                }}
              >
                Open
              </a>
              <button
                className="button-ghost text-xs"
                type="button"
                onClick={() => editMaterial(material)}
              >
                Edit
              </button>
              <button
                className="button-ghost text-xs"
                type="button"
                onClick={() => {
                  setError("");
                  setReplaceTarget(material);
                  setFile(null);
                  if (replaceRef.current) replaceRef.current.value = "";
                }}
              >
                Replace file
              </button>
              <button
                className="button-ghost text-xs text-rose-600"
                type="button"
                onClick={() => {
                  setError("");
                  setDeleteTarget(material);
                }}
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </section>

      {replaceTarget && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/60 p-4">
          <form
            className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900"
            onSubmit={submitReplacement}
          >
            <h2 className="text-xl font-bold">Replace the file</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              This swaps the file on <strong>{replaceTarget.title}</strong>. The
              material keeps its link, so students are not sent to a missing
              file, and the previous file is removed only once the new one is
              saved.
            </p>
            <label className="label">
              New file
              <input
                ref={replaceRef}
                className="field"
                type="file"
                accept=".pdf,.docx,.txt,.md,.png,.jpg,.jpeg,.zip"
                onChange={chooseFile}
                required
              />
              {file && replacementCheck?.valid && (
                <span className="text-xs text-slate-500">
                  {file.name} · {formatBytes(file.size)}
                </span>
              )}
            </label>
            <div className="flex flex-wrap gap-3">
              <button
                className="button-primary"
                type="submit"
                disabled={!file || !replacementCheck?.valid || busy}
              >
                {busy ? "Replacing..." : "Replace file"}
              </button>
              <button
                className="button-secondary"
                type="button"
                onClick={() => {
                  setReplaceTarget(null);
                  setFile(null);
                  if (replaceRef.current) replaceRef.current.value = "";
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/60 p-4">
          <div className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900">
            <h2 className="text-xl font-bold">Delete this material?</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              <strong>{deleteTarget.title}</strong> will be removed, and its file
              deleted from storage. Students will no longer see it. This cannot be
              undone.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                className="button-primary"
                type="button"
                disabled={busy}
                onClick={confirmDelete}
              >
                {busy ? "Deleting..." : "Yes, delete it"}
              </button>
              <button
                className="button-secondary"
                type="button"
                onClick={() => setDeleteTarget(null)}
              >
                Keep it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
