import { useEffect, useRef, useState } from "react";
import {
  FiMenu,
  FiMoon,
  FiSun,
  FiX,
  FiBell,
  FiHelpCircle,
} from "react-icons/fi";
import { NavLink, Outlet, Link, useLocation } from "react-router-dom";
import { useAcademyAuth } from "../../hooks/useAcademyAuth";
import { useTheme } from "../../context/useTheme";
import OfflineStatus from "./OfflineStatus";
import AcademyFooter from "./AcademyFooter";
import AcademyAdminSignupAlert from "./AcademyAdminSignupAlert";
import AcademyTerminalDock from "./AcademyTerminalDock";
import { STUDENT_NAVIGATION } from "./studentNavigation";
import {
  heartbeatAcademyLearningSession,
  startAcademyLearningSession,
} from "../../lib/academy";

const TEACHER_LINKS = [
  { label: "Teacher dashboard", to: "/academy/teacher" },
  { label: "Learning space", to: "/academy/dashboard" },
  { label: "Students", to: "/academy/teacher/students" },
  { label: "Student signups", to: "/academy/teacher/signups" },
  { label: "Courses", to: "/academy/teacher/courses" },
  { label: "Lessons", to: "/academy/teacher/lessons" },
  { label: "Analytics", to: "/academy/teacher/analytics" },
  { label: "Classes", to: "/academy/teacher/classes" },
  { label: "Assignments", to: "/academy/teacher/assignments" },
  { label: "Leaderboard audit", to: "/academy/teacher/leaderboard" },
];

const GRADER_LINKS = [
  { label: "Student dashboard", to: "/academy/dashboard" },
  { label: "Grading inbox", to: "/academy/grading" },
  { label: "Capstone projects", to: "/academy/grading/capstones" },
];

const ADMIN_LINKS = [
  { label: "Dashboard", to: "/academy/admin" },
  { label: "Content", to: "/academy/admin/content" },
  { label: "Students", to: "/academy/admin/students" },
  { label: "Registrations", to: "/academy/admin/registrations" },
  { label: "Notifications", to: "/academy/admin/notifications" },
  { label: "Messages", to: "/academy/admin/messages" },
  { label: "Classes", to: "/academy/admin/schedule" },
  { label: "Submissions", to: "/academy/admin/submissions" },
  { label: "Final projects", to: "/academy/admin/capstones" },
  { label: "Analytics", to: "/academy/admin/analytics" },
  { label: "Leaderboard", to: "/academy/admin/leaderboard" },
  { label: "Settings", to: "/academy/admin/settings" },
];

const SCHOOL_ADMIN_LINKS = [
  { label: "School dashboard", to: "/academy/school-admin" },
  { label: "Learning space", to: "/academy/dashboard" },
  { label: "Leaderboard audit", to: "/academy/school-admin/leaderboard" },
  { label: "Messages", to: "/academy/school-admin/messages" },
];

const LEARNING_ACTIVITY_WINDOW_MS = 180000;

function useSessionHeartbeat(isStudent, userId, pathname) {
  const learningSession = useRef(null);
  const heartbeatInFlight = useRef(false);
  const lastHiddenSession = useRef(null);
  const lastActivity = useRef(Date.now());
  const routeRef = useRef(pathname);
  routeRef.current = pathname;

  useEffect(() => {
    if (!isStudent) return;

    let cancelled = false;

    const sendHeartbeat = async (
      sessionId,
      visibilityState = "visible",
      active = true,
    ) => {
      if (!sessionId || heartbeatInFlight.current) return;
      if (!active && lastHiddenSession.current === sessionId) return;

      heartbeatInFlight.current = true;
      try {
        await heartbeatAcademyLearningSession(
          sessionId,
          routeRef.current,
          visibilityState,
          active,
        );
        if (!active) lastHiddenSession.current = sessionId;
      } finally {
        heartbeatInFlight.current = false;
      }
    };

    startAcademyLearningSession(routeRef.current)
      .then(({ data }) => {
        if (!cancelled) learningSession.current = data;
        else if (data?.id) sendHeartbeat(data.id, "hidden", false);
      })
      .catch(() => {});

    const markActivity = () => {
      lastActivity.current = Date.now();
    };

    const ACTIVITY_EVENTS = ["pointerdown", "keydown", "scroll", "mousemove"];
    ACTIVITY_EVENTS.forEach((event) =>
      window.addEventListener(event, markActivity, { passive: true }),
    );

    const heartbeat = window.setInterval(() => {
      const activeRecently =
        Date.now() - lastActivity.current <= LEARNING_ACTIVITY_WINDOW_MS;
      if (
        document.visibilityState === "visible" &&
        activeRecently &&
        learningSession.current
      ) {
        sendHeartbeat(learningSession.current.id, "visible", true);
      }
    }, 30000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible" && learningSession.current) {
        lastActivity.current = Date.now();
      } else if (learningSession.current) {
        sendHeartbeat(learningSession.current.id, "hidden", false);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      cancelled = true;
      window.clearInterval(heartbeat);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      ACTIVITY_EVENTS.forEach((event) =>
        window.removeEventListener(event, markActivity),
      );
      if (learningSession.current) {
        sendHeartbeat(learningSession.current.id, "hidden", false);
      }
    };
  }, [isStudent, userId]);
}

export default function AcademyLayout({
  workspace = "student",
  aboveOutlet = null,
}) {
  const { profile, user, signOut, isAdmin, isSchoolAdmin, isTeacher, isStudent } =
    useAcademyAuth();
  const { theme, applyTheme } = useTheme();
  const { pathname } = useLocation();
  const [navigationOpen, setNavigationOpen] = useState(false);
  const [terminalPanel, setTerminalPanel] = useState(null);

  const canLearn = isStudent || isAdmin || isSchoolAdmin || isTeacher;
  useSessionHeartbeat(canLearn && workspace === "student", user?.id, pathname);

  useEffect(() => {
    setNavigationOpen(false);
  }, [pathname]);

  const academyThemeApplied = useRef(false);
  useEffect(() => {
    if (academyThemeApplied.current) return;
    academyThemeApplied.current = true;
    const stored = localStorage.getItem("academy-theme");
    const preferred = stored === "dark" ? "dark" : "light";
    if (preferred !== theme) applyTheme(preferred, "academy-theme");
  }, [applyTheme, theme]);

  const displayName =
    profile?.display_name || user?.email?.split("@")[0] || "Student";
  const accessLabel =
    workspace === "grader"
      ? "Grader"
      : isAdmin
        ? "Superadmin"
        : isSchoolAdmin
          ? "School admin"
          : isTeacher
            ? "Teacher"
            : "Student";
  const profileIncomplete =
    isStudent &&
    (!profile?.display_name?.trim() || !profile?.school_id || !profile?.state);

  const navigationLinks =
    {
      student: STUDENT_NAVIGATION,
      teacher: TEACHER_LINKS,
      grader: GRADER_LINKS,
      admin: ADMIN_LINKS,
      "school-admin": SCHOOL_ADMIN_LINKS,
    }[workspace] || STUDENT_NAVIGATION;
  const workspaceLabel = {
    student: "Learning space",
    teacher: "Teacher workspace",
    grader: "Grading workspace",
    admin: "Administration",
    "school-admin": "School workspace",
  }[workspace];

  const dashboardPath = {
    student: "/academy/dashboard",
    teacher: "/academy/teacher",
    grader: "/academy/dashboard",
    admin: "/academy/admin",
    "school-admin": "/academy/school-admin",
  }[workspace];
  const staffDashboardPath = isAdmin
    ? "/academy/admin"
    : isSchoolAdmin
      ? "/academy/school-admin"
      : isTeacher
        ? "/academy/teacher"
        : null;

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    applyTheme(next, "academy-theme");
    localStorage.setItem("academy-theme", next);
  };

  return (
    <div className="academy-shell flex min-h-screen flex-col bg-[#F2F4F8] text-[#101425] dark:bg-[#0B0F1A] dark:text-slate-100">
      <header className="border-b border-slate-200 bg-white/95 dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-3 px-3 py-2 sm:min-h-20 sm:gap-4 sm:px-6 sm:py-3">
          <Link
            to={dashboardPath}
            className="flex min-w-0 shrink-0 items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
            aria-label="Academy"
          >
            <img
              src="/images/ate-logo.jpg"
              alt="Academy"
              className="h-10 w-10 rounded-lg object-cover sm:h-12 sm:w-12"
            />
            {workspace === "admin" && (
              <span className="hidden min-w-0 sm:block">
                <span className="block truncate text-sm font-bold text-slate-900 dark:text-white">
                  Algorise Tech Explorers
                </span>
                <span className="block text-xs text-slate-500 dark:text-slate-400">
                  Academy control room
                </span>
              </span>
            )}
          </Link>

          <div className="ml-auto flex min-w-0 items-center gap-2 sm:gap-3">
            <div className="flex shrink-0 items-center gap-2 border-r border-slate-200 pr-2 dark:border-slate-800 sm:gap-3 sm:pr-3">
              <OfflineStatus />
              <Link
                to="/academy/faq"
                state={{ returnTo: pathname }}
                title="Course navigation help"
                aria-label="Course navigation help"
                className="hidden h-10 w-10 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-700 transition hover:border-cyan-400 hover:text-cyan-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 dark:border-slate-700 dark:text-slate-200 dark:hover:text-cyan-300 lg:grid"
              >
                <FiHelpCircle aria-hidden="true" className="text-lg" />
              </Link>
              <Link
                to={
                  workspace === "admin"
                    ? "/academy/admin/notifications"
                    : "/academy/notifications"
                }
                className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-700 hover:border-amber-400 hover:text-amber-600 lg:hidden dark:border-slate-700 dark:text-slate-200"
                aria-label="Notifications"
              >
                <FiBell />
              </Link>
            </div>
            <span className="hidden min-w-0 max-w-[12rem] text-right sm:block sm:max-w-[14rem]">
              <span className="hidden truncate text-sm text-slate-600 dark:text-slate-300 sm:block">
                {displayName}
              </span>
              <span className="block truncate rounded-full bg-teal-50 px-2.5 py-1 text-[0.68rem] font-semibold uppercase tracking-wide text-teal-700 dark:bg-teal-950/50 dark:text-teal-300">
                {accessLabel}
              </span>
            </span>
            <div className="hidden items-center gap-2 lg:flex">
              <button
                type="button"
                className="button-secondary grid min-h-11 min-w-11 place-items-center px-2 py-1.5"
                onClick={toggleTheme}
                aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              >
                {theme === "dark" ? <FiSun /> : <FiMoon />}
              </button>
              <button
                type="button"
                className="button-secondary min-h-11 px-3 py-1.5 text-sm"
                onClick={signOut}
              >
                Sign out
              </button>
            </div>
          </div>
          <button
            type="button"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-700 hover:border-amber-400 hover:text-amber-600 lg:hidden dark:border-slate-700 dark:text-slate-200"
            onClick={() => setNavigationOpen((open) => !open)}
            aria-label={navigationOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={navigationOpen}
            aria-controls="academy-navigation"
          >
            {navigationOpen ? <FiX /> : <FiMenu />}
          </button>
        </div>
      </header>

      {workspace === "admin" && <AcademyAdminSignupAlert />}

      {navigationOpen && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden"
          aria-label="Close navigation"
          onClick={() => setNavigationOpen(false)}
        />
      )}

      <div
        className={`mx-auto flex w-full max-w-7xl flex-1 flex-col gap-5 px-4 py-4 pb-24 sm:px-6 lg:flex-row lg:pb-6 ${
          workspace === "admin" ? "lg:gap-5" : "lg:gap-6"
        }`}
      >
        <nav
          id="academy-navigation"
          aria-label="Academy navigation"
          className={`${
            navigationOpen
              ? "visible translate-x-0"
              : "invisible -translate-x-full"
          } fixed inset-y-0 left-0 z-40 w-72 overflow-y-auto bg-white px-4 pb-6 pt-20 shadow-2xl transition-[transform,visibility] dark:bg-slate-950 lg:visible lg:sticky lg:top-4 lg:z-auto lg:flex lg:h-[calc(100vh-2rem)] lg:max-h-[calc(100vh-2rem)] lg:w-64 lg:shrink-0 lg:translate-x-0 lg:flex-col lg:overflow-y-auto lg:rounded-2xl lg:border lg:border-slate-200/80 lg:bg-white/95 lg:p-3 lg:shadow-sm lg:transition-none dark:lg:border-slate-800 dark:lg:bg-slate-950/95`}
        >
          <div className="mb-4 border-b border-slate-200 pb-4 text-xs font-semibold uppercase tracking-[0.16em] text-slate-500 dark:border-slate-800 dark:text-slate-400 lg:mb-3 lg:pt-1">
            <span className="lg:hidden">Menu</span>
            <span className="hidden lg:inline">{workspaceLabel}</span>
          </div>
          <div className="flex flex-col gap-1.5">
            {navigationLinks.map((link) => {
              const Icon = link.icon;
              if (link.panel) {
                return (
                  <button
                    key={link.to}
                    type="button"
                    onClick={() => {
                      setNavigationOpen(false);
                      setTerminalPanel(link.panel);
                    }}
                    className="flex min-h-11 w-full snap-start items-center rounded-xl px-3 py-2 text-left text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white dark:focus-visible:ring-offset-slate-950"
                  >
                    {workspace === "student" && Icon && (
                      <Icon aria-hidden="true" className="mr-3 shrink-0" />
                    )}
                    {link.label}
                  </button>
                );
              }
              return (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={workspace === "admin" && link.to === "/academy/admin"}
                  className={({ isActive }) =>
                    `flex min-h-11 w-full snap-start items-center rounded-xl px-3 py-2 text-left text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950 ${
                      link.to === "/academy/profile" && profileIncomplete
                        ? "animate-pulse border border-red-400 bg-red-50 text-red-800 motion-reduce:animate-none dark:border-red-700 dark:bg-red-950/50 dark:text-red-200"
                        : isActive
                          ? "bg-amber-300 text-slate-950 shadow-sm shadow-amber-950/10 dark:bg-amber-300 dark:text-slate-950"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                    }`
                  }
                  aria-label={
                    link.to === "/academy/profile" && profileIncomplete
                      ? "Profile incomplete. Complete your school and state."
                      : undefined
                  }
                >
                  {workspace === "student" && Icon && (
                    <Icon aria-hidden="true" className="mr-3 shrink-0" />
                  )}
                  {link.label}
                  {link.to === "/academy/profile" && profileIncomplete && (
                    <span className="ml-2 rounded-full bg-red-200 px-2 py-0.5 text-[0.65rem] font-bold uppercase text-red-900 dark:bg-red-900 dark:text-red-100">
                      Complete
                    </span>
                  )}
                </NavLink>
              );
            })}
          </div>
          <Link
            to="/academy/faq"
            state={{ returnTo: pathname }}
            className="mt-4 flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-cyan-50 hover:text-cyan-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-cyan-300 lg:hidden"
          >
            <FiHelpCircle aria-hidden="true" />
            Help and FAQ
          </Link>
          <div className="mt-6 border-t border-slate-200 pt-4 dark:border-slate-800 lg:hidden">
            <div className="mb-3 flex items-center justify-between gap-3">
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Appearance
              </span>
              <button
                type="button"
                className="button-secondary grid min-h-11 min-w-11 place-items-center px-2 py-1.5"
                onClick={toggleTheme}
                aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              >
                {theme === "dark" ? <FiSun /> : <FiMoon />}
              </button>
            </div>
            <button
              type="button"
              className="button-secondary w-full justify-center"
              onClick={signOut}
            >
              Sign out
            </button>
          </div>
        </nav>

        <main
          className={`academy-workspace-content mx-auto min-w-0 w-full flex-1 ${
            workspace === "student"
              ? "academy-student-content max-w-6xl"
              : "max-w-full"
          }`}
        >
          {workspace === "student" && staffDashboardPath && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-200 bg-cyan-50 px-4 py-3 text-sm dark:border-cyan-900 dark:bg-cyan-950/40">
              <span className="text-slate-700 dark:text-slate-200">
                You are learning with your staff account. Your progress is
                saved to this account only.
              </span>
              <Link
                to={staffDashboardPath}
                className="font-bold text-cyan-800 underline underline-offset-2 hover:text-cyan-950 dark:text-cyan-300 dark:hover:text-cyan-100"
              >
                Return to staff workspace
              </Link>
            </div>
          )}
          {profileIncomplete && (
            <p
              role="alert"
              className="mb-4 rounded-xl border border-red-300 bg-red-50 p-4 text-sm font-semibold text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200"
            >
              Your profile needs attention. Add your school and confirm your
              state in{" "}
              <Link
                to="/academy/profile"
                className="underline underline-offset-2"
              >
                Profile
              </Link>{" "}
              to complete your account.
            </p>
          )}
          {workspace !== "student" && aboveOutlet}
          <Outlet />
        </main>
      </div>

      {isStudent && (
        <nav
          aria-label="Quick navigation"
          className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-slate-200 bg-white/95 px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1 backdrop-blur lg:hidden dark:border-slate-800 dark:bg-slate-950/95"
        >
          {STUDENT_NAVIGATION.filter(({ quickAccess }) => quickAccess).map(
            ({ label, to, icon: Icon, end = false }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex min-h-12 flex-col items-center justify-center rounded-lg px-1 text-[0.68rem] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                    isActive
                      ? "text-amber-600 dark:text-amber-400"
                      : "text-slate-500 dark:text-slate-400"
                  }`
                }
                aria-label={label}
              >
                <Icon aria-hidden="true" className="text-base" />
                <span>{label}</span>
              </NavLink>
            ),
          )}
        </nav>
      )}

      {workspace === "student" && (
        <AcademyTerminalDock
          open={terminalPanel !== null}
          mode={terminalPanel ?? "shell"}
          onSelect={setTerminalPanel}
          onClose={() => setTerminalPanel(null)}
        />
      )}

      <AcademyFooter />
    </div>
  );
}
