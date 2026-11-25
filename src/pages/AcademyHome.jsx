import { useEffect, useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { FiBookOpen, FiCode, FiCpu } from "react-icons/fi";
import { useTheme } from "../context/useTheme";
import { useAcademyAuth } from "../hooks/useAcademyAuth";
import AcademyFooter from "../components/academy/AcademyFooter";
import AcademyLoadingScreen from "../components/academy/AcademyLoadingScreen";
import Seo from "../components/seo/Seo";
import { ACADEMY } from "../data/academy";
import {
  coursePath,
  courseSummary,
  fetchPublicCourses,
} from "../lib/publicCourses";

const tracks = [
  {
    name: "Python for AI/ML",
    detail: "Explore data, machine learning, and the ideas behind intelligent systems.",
    label: "Code & intelligence",
    meta: "Build notebooks, models, and explainable experiments",
    icon: FiCode,
    accent:
      "border-teal-200 bg-teal-50 text-teal-800 dark:border-teal-900 dark:bg-teal-950/50 dark:text-teal-200",
  },
  {
    name: "C++ for embedded systems",
    detail: "Write firmware and learn how code connects to microcontrollers and hardware.",
    label: "Code & hardware",
    meta: "Build sensor, automation, and robotics projects",
    icon: FiCpu,
    accent:
      "border-violet-200 bg-violet-50 text-violet-800 dark:border-violet-900 dark:bg-violet-950/50 dark:text-violet-200",
  },
  {
    name: "PictoBlox intro track",
    detail: "Start with visual programming, then grow your confidence to write code.",
    label: "A friendly first step",
    meta: "Build confidence before your first text-based program",
    icon: FiBookOpen,
    accent:
      "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200",
  },
];

const outcomes = [
  "A portfolio of working projects, not just completed videos",
  "A reliable practice habit built around small, achievable steps",
  "The confidence to read, explain, debug, and improve your own code",
];

const experiencePoints = [
  {
    label: "Every week",
    value: "Learn → build → practice",
    detail: "Short lessons lead directly to a hands-on task and a useful next step.",
  },
  {
    label: "When you get stuck",
    value: "Support, not silence",
    detail: "Ask for help, review feedback, and keep moving without waiting for a perfect attempt.",
  },
  {
    label: "At the finish",
    value: "Show what you made",
    detail: "Bring your best work together into a project you can explain with confidence.",
  },
];

const learningSteps = [
  {
    n: "01",
    title: "Learn",
    body: "Build foundations in software and hardware with guidance from people who use them.",
  },
  {
    n: "02",
    title: "Build",
    body: "Turn each new idea into something working, while it is still fresh.",
  },
  {
    n: "03",
    title: "Practice",
    body: "Try focused exercises and get feedback that helps you improve.",
  },
  {
    n: "04",
    title: "Apply",
    body: "Bring your skills together in a real project you can share with confidence.",
  },
];

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950";

export default function AcademyHome() {
  const { theme, toggle } = useTheme();
  const { initializing, user, isAdmin, isSchoolAdmin, isTeacher } =
    useAcademyAuth();
  const [publishedCourses, setPublishedCourses] = useState([]);
  const [courseLoadState, setCourseLoadState] = useState("loading");
  const [courseLoadError, setCourseLoadError] = useState(null);
  const [selectedSubject, setSelectedSubject] = useState("All");

  useEffect(() => {
    let cancelled = false;
    fetchPublicCourses()
      .then((courses) => {
        if (cancelled) return;
        setPublishedCourses(courses);
        setCourseLoadState("ready");
      })
      .catch((error) => {
        if (cancelled) return;
        setCourseLoadError(error);
        setCourseLoadState("error");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const courseSubjects = useMemo(
    () => [
      "All",
      ...new Set(
        publishedCourses.map((course) => {
          const language = course.language.trim().toLowerCase();
          return language === "cpp" || language === "c++"
            ? "C++"
            : language === "python"
              ? "Python"
              : course.language;
        }),
      ),
    ],
    [publishedCourses],
  );
  const visibleCourses = publishedCourses.filter((course) => {
    if (selectedSubject === "All") return true;
    const language = course.language.trim().toLowerCase();
    return selectedSubject === "C++"
      ? language === "cpp" || language === "c++"
      : selectedSubject === "Python"
        ? language === "python"
        : course.language === selectedSubject;
  });

  if (initializing) {
    return (
      <AcademyLoadingScreen
        title="Loading Academy"
        subtitle="Checking your account"
      />
    );
  }

  if (user) {
    const dashboard = isAdmin
      ? "/academy/admin"
      : isSchoolAdmin
        ? "/academy/school-admin"
        : isTeacher
          ? "/academy/teacher"
          : "/academy/dashboard";
    return <Navigate to={dashboard} replace />;
  }

  return (
    <div className="min-h-screen overflow-hidden bg-slate-50 text-slate-950 dark:bg-slate-950 dark:text-slate-100">
      <Seo
        title={`${ACADEMY.name} | Learn Programming, C++ and AI Online`}
        description={`${ACADEMY.name} teaches Python for AI and machine learning and C++ for embedded systems through weekly lessons, graded exercises, and projects you build as you learn.`}
        path={ACADEMY.path}
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "EducationalOrganization",
          name: ACADEMY.name,
          url: ACADEMY.url,
          founder: {
            "@type": "Person",
            name: "Abdullahi Oladipupo Musliudeen",
          },
        }}
      />

      <header className="border-b border-slate-800 bg-slate-950 text-white">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-8 sm:py-5">
        <Link
          to="/academy"
          className={`flex min-w-0 items-center gap-2.5 rounded-lg ${focusRing}`}
          aria-label={`${ACADEMY.name} home`}
        >
          <img
            src="/images/ate-icon-192.png"
            alt=""
            width="40"
            height="40"
            className="h-10 w-10 shrink-0 rounded-xl"
          />
          <span className="max-w-44 text-sm font-extrabold leading-tight tracking-tight sm:max-w-none sm:text-base">
            {ACADEMY.name}
          </span>
        </Link>
        <nav aria-label="Academy links" className="flex shrink-0 items-center gap-1 sm:gap-2">
          <a
            href="#tracks"
            className={`hidden min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-slate-300 hover:bg-slate-800 hover:text-white md:inline-flex ${focusRing}`}
          >
            Tracks
          </a>
          <a
            href="#method"
            className={`hidden min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-slate-300 hover:bg-slate-800 hover:text-white md:inline-flex ${focusRing}`}
          >
            Method
          </a>
          <Link
            to="/academy/faq"
            className={`hidden min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-slate-300 hover:bg-slate-800 hover:text-white sm:inline-flex ${focusRing}`}
          >
            Help
          </Link>
          <button
            type="button"
            className={`min-h-11 rounded-lg border border-slate-700 bg-slate-900 px-3 text-sm font-semibold text-slate-200 transition-colors hover:border-slate-500 ${focusRing}`}
            onClick={toggle}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          >
            {theme === "dark" ? "Light mode" : "Dark mode"}
          </button>
        </nav>
        </div>
      </header>

      <main>
        <section className="relative isolate overflow-hidden border-b border-slate-800 bg-slate-950 text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-32 -z-10 h-[28rem] w-[28rem] rounded-full bg-cyan-400/15 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-48 left-1/3 -z-10 h-96 w-96 rounded-full bg-violet-500/10 blur-3xl"
          />
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 sm:px-8 sm:py-16 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-16 lg:py-20">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-teal-800 bg-teal-950/60 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-teal-200">
                <span className="h-2 w-2 rounded-full bg-teal-500" aria-hidden="true" />
                Learn by making
              </p>
              <h1 className="mt-5 max-w-2xl text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
                Build things that actually run.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-slate-300 sm:text-lg sm:leading-8">
                A hands-on program in Python for AI/ML and C++ for embedded
                systems, for students who would rather ship a project than sit
                through another slideshow. PictoBlox gives first-timers a way in.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Link
                  to="/academy/signup"
                  className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-extrabold text-slate-950 shadow-sm transition hover:bg-amber-300 ${focusRing}`}
                >
                  Apply to Academy
                </Link>
                <Link
                  to="/academy/login"
                  className={`inline-flex min-h-12 items-center justify-center rounded-xl border border-slate-700 px-5 py-3 text-sm font-bold text-slate-100 transition hover:border-slate-500 hover:bg-slate-900 ${focusRing}`}
                >
                  Student sign in
                </Link>
              </div>
              <p className="mt-4 text-xs leading-5 text-slate-400">
                New here? Apply to create your student account. Already enrolled?
                Sign in to continue.
              </p>
              <div className="mt-8 grid max-w-xl grid-cols-3 gap-3 border-t border-slate-800 pt-5">
                {[
                  ["Weekly", "guided lessons"],
                  ["Build-first", "practical work"],
                  ["Real", "project outcomes"],
                ].map(([value, label]) => (
                  <div key={value}>
                    <p className="text-sm font-extrabold text-white">
                      {value}
                    </p>
                    <p className="mt-1 text-xs leading-4 text-slate-400">
                      {label}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div id="tracks" className="grid gap-3 scroll-mt-8">
              {tracks.map(({ name, detail, label, meta, icon: Icon, accent }, index) => (
                <article
                  key={name}
                  className={`rounded-2xl border p-4 shadow-sm transition-transform duration-200 hover:-translate-y-0.5 sm:p-5 ${accent}`}
                >
                  <div className="flex items-start gap-4">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/80 dark:bg-slate-950/40">
                      <Icon aria-hidden="true" className="text-xl" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold uppercase tracking-wide opacity-75">
                        {label} · 0{index + 1}
                      </p>
                      <h2 className="mt-1 text-base font-extrabold sm:text-lg">
                        {name}
                      </h2>
                      <p className="mt-1 text-sm leading-6 opacity-90">
                        {detail}
                      </p>
                      <p className="mt-3 text-xs font-bold uppercase tracking-wide opacity-75">
                        {meta}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section
          aria-label="Published courses"
          className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-8 sm:py-20"
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-700 dark:text-teal-300">
                Course library
              </p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
                Choose a learning path
              </h2>
              <p className="mt-3 leading-7 text-slate-600 dark:text-slate-300">
                Explore the courses currently published in the Academy.
              </p>
            </div>
            {courseSubjects.length > 1 && (
              <div
                className="flex flex-wrap gap-2"
                aria-label="Filter courses by subject"
              >
                {courseSubjects.map((subject) => (
                  <button
                    key={subject}
                    type="button"
                    aria-pressed={selectedSubject === subject}
                    onClick={() => setSelectedSubject(subject)}
                    className={`min-h-11 rounded-full border px-4 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950 ${
                      selectedSubject === subject
                        ? "border-slate-950 bg-slate-950 text-white dark:border-white dark:bg-white dark:text-slate-950"
                        : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                    }`}
                  >
                    {subject}
                  </button>
                ))}
              </div>
            )}
          </div>

          {courseLoadState === "loading" && (
            <p className="mt-8 text-sm text-slate-600 dark:text-slate-300" role="status">
              Loading published courses…
            </p>
          )}
          {courseLoadState === "error" && (
            <p
              className="mt-8 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200"
              role="alert"
            >
              {courseLoadError?.code === "SUPABASE_NOT_CONFIGURED"
                ? "The course catalogue is temporarily unavailable."
                : "Published courses could not be loaded. Please try again later."}
            </p>
          )}
          {courseLoadState === "ready" && visibleCourses.length === 0 && (
            <p className="mt-8 text-sm text-slate-600 dark:text-slate-300">
              No published courses are available for this subject yet.
            </p>
          )}
          {courseLoadState === "ready" && visibleCourses.length > 0 && (
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visibleCourses.map((course) => (
                <article
                  key={course.id}
                  className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                >
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-teal-700 dark:text-teal-300">
                    {course.language}
                  </p>
                  <h3 className="mt-2 text-xl font-extrabold text-slate-950 dark:text-white">
                    {course.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                    {courseSummary(course)}
                  </p>
                  <p className="mt-4 text-sm font-semibold text-slate-700 dark:text-slate-200">
                    {course.durationWeeks} weeks
                  </p>
                  <Link
                    to={coursePath(course.slug)}
                    aria-label={`View ${course.title}`}
                    className={`mt-auto inline-flex min-h-11 items-center justify-center self-start rounded-lg bg-slate-950 px-4 text-sm font-bold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200 ${focusRing}`}
                  >
                    View course
                  </Link>
                </article>
              ))}
            </div>
          )}
        </section>

        <section id="outcomes" className="border-y border-slate-200 bg-slate-100/70 dark:border-slate-800 dark:bg-slate-900/40">
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-14 sm:px-8 sm:py-20 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
            <div className="max-w-lg">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-700 dark:text-violet-300">
                The point of the programme
              </p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
                Leave with proof you can build.
              </h2>
              <p className="mt-4 leading-7 text-slate-600 dark:text-slate-300">
                The Academy is designed to make progress visible. You do not
                need to arrive as an expert; you need a path that helps you
                practise consistently and finish useful work.
              </p>
              <Link
                to="/academy/faq"
                className={`mt-6 inline-flex min-h-11 items-center rounded-lg border border-slate-300 px-4 text-sm font-bold text-slate-800 hover:border-slate-400 hover:bg-white dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800 ${focusRing}`}
              >
                Read how the Academy works
              </Link>
            </div>
            <ul className="grid gap-3">
              {outcomes.map((outcome, index) => (
                <li
                  key={outcome}
                  className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950/60"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-violet-100 text-xs font-extrabold text-violet-800 dark:bg-violet-950 dark:text-violet-200">
                    0{index + 1}
                  </span>
                  <span className="pt-1 text-sm font-bold leading-6 text-slate-800 dark:text-slate-100">
                    {outcome}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section
          id="experience"
          className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-8 sm:py-20"
        >
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-700 dark:text-teal-300">
              Designed for momentum
            </p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
              A learning system that respects your time.
            </h2>
          </div>
          <div className="mt-8 grid gap-3 md:grid-cols-3">
            {experiencePoints.map((point) => (
              <article
                key={point.label}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                  {point.label}
                </p>
                <h3 className="mt-3 text-lg font-extrabold">{point.value}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                  {point.detail}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section
          id="method"
          className="mx-auto w-full max-w-6xl scroll-mt-8 px-4 py-14 sm:px-8 sm:py-20"
        >
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-700 dark:text-teal-300">
              A clear path from curiosity to confidence
            </p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
              How the cohort runs
            </h2>
            <p className="mt-3 leading-7 text-slate-600 dark:text-slate-300">
              Four stages, repeated for every module, so students always know
              what comes next—and why they are learning it.
            </p>
          </div>
          <ol className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {learningSteps.map((step) => (
              <li
                key={step.title}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <span className="inline-flex h-9 min-w-9 items-center justify-center rounded-full bg-slate-100 px-2 text-xs font-extrabold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {step.n}
                </span>
                <h3 className="mt-4 text-lg font-extrabold">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                  {step.body}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-8 sm:pb-20">
          <div className="relative isolate overflow-hidden rounded-3xl bg-slate-950 px-5 py-8 text-white sm:px-8 sm:py-10 lg:flex lg:items-center lg:justify-between lg:gap-8">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-10 -top-20 -z-10 h-64 w-64 rounded-full bg-amber-400/20 blur-3xl"
            />
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-amber-300">
                Your next project starts here
              </p>
              <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">
                Ready to start learning?
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-300 sm:text-base">
                Applications for the next cohort are open now. Start your
                application and take the first step toward building something real.
              </p>
            </div>
            <Link
              to="/academy/signup"
              className={`mt-6 inline-flex min-h-12 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-extrabold text-slate-950 transition hover:bg-amber-300 sm:w-auto lg:mt-0 ${focusRing}`}
            >
              Start your application
            </Link>
          </div>
        </section>
      </main>

      <AcademyFooter isPublic />
    </div>
  );
}
