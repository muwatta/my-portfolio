import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FiBookOpen, FiDownload, FiSearch, FiTrendingUp } from "react-icons/fi";
import { useAcademyAuth } from "../hooks/useAcademyAuth";
import {
  getAcademyCourseMaterials,
  getAcademyMaterialUrl,
  getActiveCourseForStudent,
  recordAcademyMaterialDownload,
} from "../lib/academy";
import {
  OFFLINE_MATERIAL_CACHE,
  OFFLINE_STORES,
  removeOfflineAsset,
} from "../lib/offlineStore";
import { fetchWithOfflineFallback } from "../lib/academyOffline";
import AcademyConnectionState from "../components/academy/AcademyConnectionState";
import AcademyBookCover from "../components/academy/AcademyBookCover";
import { useNetworkStatus } from "../hooks/useNetworkStatus";
import { settle } from "../lib/settle";

function formatBytes(bytes) {
  const value = Number(bytes  ??  0);
  if (!value) return "";
  if (value < 1024 * 1024) return `${Math.round(value / 1024)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}

const fileName = (material) =>
  material.original_filename || (material.storage_path ?? "").split("/").pop();

export default function AcademyMaterials() {
  const { user } = useAcademyAuth();
  const [materials, setMaterials] = useState([]);
  const [state, setState] = useState("loading");
  const [downloaded, setDownloaded] = useState({});
  const [urls, setUrls] = useState({});
  const [downloading, setDownloading] = useState("");
  const [downloadError, setDownloadError] = useState("");
  const [downloadMessage, setDownloadMessage] = useState("");
  const [search, setSearch] = useState("");
  const [selectedCourse, setSelectedCourse] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const network = useNetworkStatus();
  const [reloadToken, setReloadToken] = useState(0);
  const courses = useMemo(() => {
    const uniqueCourses = new Map();
    materials.forEach((material) => {
      if (material.course_id && material.academy_courses?.title) {
        uniqueCourses.set(material.course_id, material.academy_courses.title);
      }
    });
    return [...uniqueCourses.entries()].map(([id, title]) => ({ id, title }));
  }, [materials]);
  const filteredMaterials = useMemo(() => {
    const query = search.trim().toLowerCase();
    return materials
      .filter((material) => {
        const matchesCourse =
          selectedCourse === "all" || material.course_id === selectedCourse;
        const matchesSearch =
          !query ||
          `${material.title} ${material.academy_courses?.title ?? ""} ${fileName(material)}`
            .toLowerCase()
            .includes(query);
        return matchesCourse && matchesSearch;
      })
      .sort((a, b) =>
        sortBy === "popular"
          ? Number(b.download_count ?? 0) - Number(a.download_count ?? 0)
          : new Date(b.created_at ?? 0) - new Date(a.created_at ?? 0),
      );
  }, [materials, search, selectedCourse, sortBy]);
  useEffect(() => {
    let cancelled = false;
    async function load() {
      const course = navigator.onLine ? await getActiveCourseForStudent(user.id) : { data: null };
      const result = await fetchWithOfflineFallback({
        userId: user.id,
        store: OFFLINE_STORES.materials,
        id: "list:materials",
        fetcher: () => getAcademyCourseMaterials(course?.data?.id),
      });
      if (cancelled) return;
      setMaterials(result.data ?? []);
      setState(result.error ? "error" : "ready");
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [user.id, reloadToken]);

  // A real URL per material, resolved through getAcademyMaterialUrl.
  //
  // This used to build `/${storage_path}` on the app's own origin. For a
  // committed file that is right. For an uploaded one it is not: the bucket is
  // private and the object key is not a path on this origin, so the link 404ed
  // into the app's single-page fallback and the browser saved a few kilobytes of
  // index.html under the name of the PDF. That is the small file students were
  // getting, and nothing was wrong with the upload.
  useEffect(() => {
    if (!materials.length) {
      setUrls({});
      return undefined;
    }
    let cancelled = false;
    void (async () => {
      const entries = await Promise.all(
        materials.map(async (material) => {
          const result = await settle(() =>
            getAcademyMaterialUrl(material),
          );
          if (result.error) return [material.id, null];
          return [material.id, result.data?.url ?? null];
        }),
      );
      if (!cancelled) setUrls(Object.fromEntries(entries));
    })();
    return () => {
      cancelled = true;
    };
  }, [materials]);

  // Checked against the resolved URL, so "downloaded" means the actual file is
  // on the device and not some address that never served it.
  useEffect(() => {
    if (!materials.length || !("caches" in window)) return;
    void Promise.all(
      materials.map(async (material) => {
        const url = urls[material.id];
        return [material.id, url ? Boolean(await caches.match(url)) : false];
      }),
    ).then((entries) => setDownloaded(Object.fromEntries(entries)));
  }, [materials, urls]);

  async function downloadMaterial(material) {
    const url = urls[material.id];
    setDownloadError("");
    setDownloadMessage("");
    if (!url) {
      setDownloadError("The file is not ready yet. Please try again.");
      return;
    }
    setDownloading(material.id);
    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error("The material could not be downloaded. Please try again.");
      }
      const cacheResponse = response.clone();
      const blob = await response.blob();
      if (!blob.size) {
        throw new Error("The downloaded file was empty. Please try again.");
      }

      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = fileName(material);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);

      let savedOffline = false;
      if ("caches" in window) {
        try {
          const cache = await caches.open(OFFLINE_MATERIAL_CACHE);
          await cache.put(url, cacheResponse);
          savedOffline = true;
        } catch {
          setDownloadError(
            "The file was downloaded, but could not be saved for offline use on this device.",
          );
        }
      }

      const { error } = await recordAcademyMaterialDownload(material.id);
      if (error) {
        setDownloadError(
          "The file was downloaded, but its download count could not be recorded. Please tell your administrator.",
        );
      } else if (savedOffline) {
        setDownloadMessage("Downloaded and saved for offline use.");
      } else {
        setDownloadMessage("Download complete.");
      }
      setDownloaded((current) => ({ ...current, [material.id]: savedOffline }));
    } catch (error) {
      setDownloadError(
        error instanceof Error
          ? error.message
          : "The material could not be downloaded. Please try again.",
      );
    } finally {
      setDownloading("");
    }
  }

  async function removeMaterial(material) {
    const url = urls[material.id];
    if (!url) return;
    try {
      await removeOfflineAsset(url);
      setDownloaded((current) => ({ ...current, [material.id]: false }));
      setDownloadError("");
      setDownloadMessage("");
    } catch {
      setDownloadError("The offline copy could not be removed. Please try again.");
    }
  }

  return (
    <div className="space-y-8">
      <header className="overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-cyan-900 p-7 text-white shadow-xl sm:p-10">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-cyan-300">
          Algorise digital library
        </p>
        <div className="mt-4 grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <h1 className="text-3xl font-extrabold sm:text-4xl">
              A bookshelf for your next big idea.
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-200 sm:text-base">
              Browse course books and practical guides, open them in your
              browser, or save them for offline learning.
            </p>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur">
            <FiBookOpen aria-hidden="true" className="h-6 w-6 text-cyan-300" />
            <span className="text-sm font-semibold">
              {materials.length} {materials.length === 1 ? "book" : "books"} in your library
            </span>
          </div>
        </div>
      </header>
      {!navigator.onLine && (
        <p className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          Offline learning mode. Downloaded materials remain available from this device.
        </p>
      )}
      {downloadError && (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
          {downloadError}
        </p>
      )}
      {downloadMessage && (
        <p
          role="status"
          className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800"
        >
          {downloadMessage}
        </p>
      )}
      {state === "ready" && materials.length > 0 && (
        <section className="space-y-4" aria-label="Search and browse books">
          <div className="flex flex-col gap-3 sm:flex-row">
            <label className="relative flex-1">
              <span className="sr-only">Search books</span>
              <FiSearch
                aria-hidden="true"
                className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
              />
              <input
                className="field rounded-full py-3 pl-12"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search titles, courses, and file names"
              />
            </label>
            <label className="sr-only" htmlFor="academy-material-sort">
              Sort books
            </label>
            <select
              id="academy-material-sort"
              className="field rounded-full sm:w-52"
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
            >
              <option value="newest">Recently added</option>
              <option value="popular">Most downloaded</option>
            </select>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-2" aria-label="Filter books by course">
            {[
              { id: "all", title: "All books" },
              ...courses,
            ].map((course) => {
              const selected = selectedCourse === course.id;
              return (
                <button
                  key={course.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setSelectedCourse(course.id)}
                  className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition ${selected ? "bg-slate-900 text-white dark:bg-cyan-400 dark:text-slate-950" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-cyan-400 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700"}`}
                >
                  {course.title}
                </button>
              );
            })}
          </div>
        </section>
      )}
      {state === "loading" && (
        <AcademyConnectionState loading title="" description="" showChallenge={false} />
      )}
      {state === "error" && (
        <p
          role="alert"
          className="rounded-xl bg-red-50 p-4 text-sm text-red-700"
        >
          Materials could not be loaded.
        </p>
      )}
      {state === "ready" && materials.length === 0 && (
        <AcademyConnectionState
          online={network.online}
          slow={network.slow}
          title={
            network.online
              ? "No materials published yet"
              : "Materials are not downloaded"
          }
          description={
            network.online
              ? "Your teacher has not published course books for this path yet."
              : "Reconnect once to see and download your course materials, then open them without a connection."
          }
          onRetry={
            network.online
              ? undefined
              : () => setReloadToken((value) => value + 1)
          }
        />
      )}
      {materials.length > 0 && filteredMaterials.length === 0 && (
        <p className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
          No books match that search. Try another title or course.
        </p>
      )}
      {filteredMaterials.length > 0 && (
        <ul className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {filteredMaterials.map((material) => {
            const url = urls[material.id];
            const courseTitle = material.academy_courses?.title || "Academy course book";
            const downloads = Number(material.download_count ?? 0);
            return (
              <li
                key={material.id}
                className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:border-cyan-300 hover:shadow-xl dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="grid grid-cols-[38%_1fr] gap-4 p-4">
                  <AcademyBookCover
                    title={material.title}
                    subtitle={courseTitle}
                    compact
                  />
                  <div className="flex min-w-0 flex-col py-1">
                    <p className="text-xs font-bold uppercase tracking-wide text-cyan-700 dark:text-cyan-300">
                      {material.lesson_id ? "Lesson guide" : "Course book"}
                    </p>
                    <h2 className="mt-2 line-clamp-3 text-lg font-extrabold leading-snug text-slate-900 dark:text-white">
                      {material.title}
                    </h2>
                    <p className="mt-2 line-clamp-2 text-sm text-slate-500 dark:text-slate-400">
                      {courseTitle}
                    </p>
                    <div className="mt-auto pt-4 text-xs text-slate-500">
                      <p>{formatBytes(material.file_size_bytes) || "Digital edition"}</p>
                      <p className="mt-1 inline-flex items-center gap-1">
                        <FiTrendingUp aria-hidden="true" />
                        {downloads} {downloads === 1 ? "download" : "downloads"}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 border-t border-slate-100 px-4 py-4 dark:border-slate-800">
                  {url ? (
                    <>
                      <a
                        className="button-primary inline-flex flex-1 items-center justify-center gap-2"
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <FiBookOpen aria-hidden="true" />
                        Read book
                      </a>
                      <button
                        type="button"
                        aria-label={`Download ${material.title}`}
                        className="button-secondary inline-flex items-center justify-center gap-2"
                        onClick={() => downloadMaterial(material)}
                        disabled={downloading === material.id}
                      >
                        <FiDownload aria-hidden="true" />
                        {downloading === material.id ? "Saving..." : "Download"}
                      </button>
                      {downloaded[material.id] && (
                      <button
                        type="button"
                        className="button-secondary w-full"
                        onClick={() => removeMaterial(material)}
                      >
                        Remove offline copy
                      </button>
                      )}
                    </>
                  ) : (
                    <p className="text-sm text-slate-500" role="status">
                      Preparing secure book link...
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <p className="text-sm text-slate-500 dark:text-slate-400">
        Prefer to start where you left off?{" "}
        <Link className="text-cyan-600 dark:text-cyan-300" to="/academy/dashboard">
          Go to your dashboard
        </Link>
      </p>
    </div>
  );
}