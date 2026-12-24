import { Fragment, lazy, Suspense, useEffect } from "react";
import { Navigate, Routes, Route, useLocation } from "react-router-dom";
import ErrorBoundary from "./components/academy/ErrorBoundary";
import { useAcademyBranding } from "./hooks/useAcademyBranding";
import { HelmetProvider } from "react-helmet-async";
import { ThemeProvider } from "./context/ThemeContext";
import PWAInstallPrompt from "./components/PWAInstallPrompt";

import Loader from "./components/layout/Loader";

const Navbar = lazy(() => import("./components/layout/Navbar"));
const Footer = lazy(() => import("./components/layout/Footer"));
const PublicMotionConfig = lazy(
  () => import("./components/layout/PublicMotionConfig"),
);

const AuthProvider = lazy(() =>
  import("./context/AuthContext").then((module) => ({
    default: module.AuthProvider,
  })),
);
const AcademyAuthProvider = lazy(() =>
  import("./context/AcademyAuthContext").then((module) => ({
    default: module.AcademyAuthProvider,
  })),
);

const Home = lazy(() => import("./pages/Home"));
const Portfolio = lazy(() => import("./pages/Portfolio"));
const PublicCourses = lazy(() => import("./pages/PublicCourses"));
const ProjectDetail = lazy(() => import("./pages/ProjectDetail"));
const CourseDetail = lazy(() => import("./pages/CourseDetail"));
const Contact = lazy(() => import("./pages/Contact"));
const About = lazy(() => import("./pages/About"));
const Blog = lazy(() => import("./pages/Blog"));
const BlogPost = lazy(() => import("./pages/BlogPost"));
const Skills = lazy(() => import("./pages/Skills"));
const Now = lazy(() => import("./pages/Now"));
const EngineeringExperience = lazy(
  () => import("./pages/EngineeringExperience"),
);

const Resume = lazy(() => import("./pages/Resume"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Admin = lazy(() => import("./pages/Admin"));
const AdminProjects = lazy(() => import("./pages/AdminProjects"));
const AdminCourses = lazy(() => import("./pages/AdminCourses"));
const AdminAchievements = lazy(() => import("./pages/AdminAchievements"));
const AdminProjectPreview = lazy(() => import("./pages/AdminProjectPreview"));
const AcademyHome = lazy(() => import("./pages/AcademyHome"));
const AcademyLogin = lazy(() => import("./pages/AcademyLogin"));
const AcademySignup = lazy(() => import("./pages/AcademySignup"));
const AcademyResetPassword = lazy(() => import("./pages/AcademyResetPassword"));
const AcademyForgotPassword = lazy(
  () => import("./pages/AcademyForgotPassword"),
);
const AcademyDeleteAccount = lazy(
  () => import("./pages/AcademyDeleteAccount"),
);
const AcademyPrivacy = lazy(() => import("./pages/AcademyPrivacy"));
const AcademyFaq = lazy(() => import("./pages/AcademyFaq"));
const AcademyDashboard = lazy(() => import("./pages/AcademyDashboard"));
const AcademyCourses = lazy(() => import("./pages/AcademyCourses"));
const AcademyLessons = lazy(() => import("./pages/AcademyLessons"));
const AcademyLesson = lazy(() => import("./pages/AcademyLesson"));
const AcademyPractice = lazy(() => import("./pages/AcademyPractice"));
const AcademyCppTerminal = lazy(() => import("./pages/AcademyCppTerminal"));
const AcademyPythonTerminal = lazy(() => import("./pages/AcademyPythonTerminal"));
const AcademyAssignments = lazy(() => import("./pages/AcademyAssignments"));
const AcademyAssignment = lazy(() => import("./pages/AcademyAssignment"));
const AcademyCapstone = lazy(() => import("./pages/AcademyCapstone"));
const AcademyCertificates = lazy(() => import("./pages/AcademyCertificates"));
const AcademyAdminCapstones = lazy(
  () => import("./pages/AcademyAdminCapstones"),
);
const AcademyProgress = lazy(() => import("./pages/AcademyProgress"));
const AcademyLeaderboard = lazy(() => import("./pages/AcademyLeaderboard"));
const AcademyLeaderboardSettings = lazy(
  () => import("./pages/AcademyLeaderboardSettings"),
);
const AcademyNotifications = lazy(() => import("./pages/AcademyNotifications"));
const AcademyDirectMessages = lazy(
  () => import("./pages/AcademyDirectMessages"),
);
const AcademyLiveRoom = lazy(() => import("./pages/AcademyLiveRoom"));
const AcademyTeacherAnalytics = lazy(
  () => import("./pages/AcademyTeacherAnalytics"),
);
const AcademyTeacherDashboard = lazy(
  () => import("./pages/AcademyTeacherDashboard"),
);
const AcademyTeacherStudents = lazy(
  () => import("./pages/AcademyTeacherStudents"),
);
const AcademyTeacherCourses = lazy(
  () => import("./pages/AcademyTeacherCourses"),
);
const AcademyTeacherLessons = lazy(
  () => import("./pages/AcademyTeacherLessons"),
);
const AcademyTeacherSubmissions = lazy(
  () => import("./pages/AcademyTeacherSubmissions"),
);
const AcademyTeacherAssignments = lazy(
  () => import("./pages/AcademyTeacherAssignments"),
);
const AcademyTeacherClasses = lazy(
  () => import("./pages/AcademyTeacherClasses"),
);
const AcademyStudentLayout = lazy(
  () => import("./components/academy/AcademyStudentLayout"),
);
const AcademyAdminLayout = lazy(
  () => import("./components/academy/AcademyAdminLayout"),
);
const AcademyTeacherLayout = lazy(
  () => import("./components/academy/AcademyTeacherLayout"),
);
const AcademyLayout = lazy(() => import("./components/academy/AcademyLayout"));
const AcademyGuard = lazy(() => import("./components/academy/AcademyGuard"));
const AcademyStudentGuard = lazy(
  () => import("./components/academy/AcademyStudentGuard"),
);
const AcademyTeacherGuard = lazy(
  () => import("./components/academy/AcademyTeacherGuard"),
);
const AcademyGraderGuard = lazy(
  () => import("./components/academy/AcademyGraderGuard"),
);
const AcademyAdminGuard = lazy(
  () => import("./components/academy/AcademyAdminGuard"),
);
const AcademySchoolAdminGuard = lazy(
  () => import("./components/academy/AcademySchoolAdminGuard"),
);
const AcademySchoolAdminDashboard = lazy(
  () => import("./pages/AcademySchoolAdminDashboard"),
);
const AcademyAdminDashboard = lazy(
  () => import("./pages/AcademyAdminDashboard"),
);
const AcademyAdminCoursePreview = lazy(
  () => import("./pages/AcademyAdminCoursePreview"),
);
const AcademyAdminContent = lazy(
  () => import("./pages/AcademyAdminContent"),
);
const AcademyAdminStudents = lazy(() => import("./pages/AcademyAdminStudents"));
const AcademyTeacherSignups = lazy(
  () => import("./pages/AcademyTeacherSignups"),
);
const AcademyAdminRegistrations = lazy(
  () => import("./pages/AcademyAdminRegistrations"),
);
const AcademyAdminStudentProfile = lazy(
  () => import("./pages/AcademyAdminStudentProfile"),
);
const AcademyAdminLevels = lazy(() => import("./pages/AcademyAdminLevels"));
const AcademyAdminPractice = lazy(() => import("./pages/AcademyAdminPractice"));
const AcademyAdminProjects = lazy(() => import("./pages/AcademyAdminProjects"));
const AcademyAdminMaterials = lazy(() => import("./pages/AcademyAdminMaterials"));
const AcademyAdminQuestionBank = lazy(() => import("./pages/AcademyAdminQuestionBank"));
const AcademyAdminExamBuilder = lazy(() => import("./pages/AcademyAdminExamBuilder"));
const AcademyAdminExamResults = lazy(() => import("./pages/AcademyAdminExamResults"));
const AcademyExams = lazy(() => import("./pages/AcademyExams"));
const AcademyMaterials = lazy(() => import("./pages/AcademyMaterials"));
const AcademyAdminAccess = lazy(() => import("./pages/AcademyAdminAccess"));
const AcademyProfile = lazy(() => import("./pages/AcademyProfile"));

const PageLoader = () => (
  <div
    className="grid min-h-screen place-items-center bg-slate-50 px-6 dark:bg-slate-950"
    role="status"
    aria-live="polite"
    aria-busy="true"
  >
    <div className="w-full max-w-sm">
      <div className="flex items-center gap-3">
        <div className="relative grid h-12 w-12 shrink-0 place-items-center">
          <span className="absolute inset-0 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600 motion-reduce:animate-none dark:border-slate-700 dark:border-t-cyan-400" />
          <span
            aria-hidden="true"
            className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 text-sm font-extrabold text-white"
          >
            M
          </span>
        </div>
        <div>
          <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Muwatta
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Preparing your page…
          </p>
        </div>
      </div>
      <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div className="h-full w-1/3 animate-pulse rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 motion-reduce:animate-none" />
      </div>
    </div>
  </div>
);

function AppShell() {
  const { pathname, search } = useLocation();
  const isAdminRoute = pathname.startsWith("/admin");
  const isAcademyRoute = pathname.startsWith("/academy");
  const isPublicRoute = !isAdminRoute && !isAcademyRoute;
  const isAcademyLoginRoute =
    pathname.replace(/\/+$/, "") === "/academy/login";
  const MotionWrapper = isAcademyLoginRoute ? Fragment : PublicMotionConfig;
  const fontSection = isAdminRoute
    ? "admin"
    : isAcademyRoute
      ? "academy"
      : pathname.startsWith("/blog")
        ? "blog"
        : "portfolio";

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [pathname]);

  return (
    <HelmetProvider>
      <ThemeProvider>
        <MotionWrapper>
          <div
            data-font-section={fontSection}
            className="min-h-screen bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-300"
          >
                <a
                  href="#main-content"
                  className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-blue-600 focus:text-white focus:text-sm focus:font-semibold"
                >
                  Skip to main content
                </a>
                <Loader>
                  {isPublicRoute && (
                    <Suspense fallback={null}>
                      <Navbar />
                    </Suspense>
                  )}
                  <main id="main-content" className="flex-grow">
                    <ErrorBoundary resetKey={`${pathname}${search}`}>
                    <Suspense fallback={<PageLoader />}>
                      <Routes>
                        <Route path="/" element={<Home />} />
                        <Route path="/portfolio" element={<Portfolio />} />
                        <Route
                          path="/portfolio/:id"
                          element={<ProjectDetail />}
                        />
                        <Route path="/courses" element={<PublicCourses />} />
                        <Route
                          path="/courses/:slug"
                          element={<CourseDetail />}
                        />
                        <Route path="/skills" element={<Skills />} />
                        <Route path="/about" element={<About />} />
                        <Route path="/blog" element={<Blog />} />
                        <Route path="/blog/:id" element={<BlogPost />} />
                        <Route path="/contact" element={<Contact />} />
                        <Route path="/now" element={<Now />} />
                        <Route
                          path="/engineering-experience"
                          element={<EngineeringExperience />}
                        />
                        <Route path="/resume" element={<Resume />} />
                        <Route path="/admin/login" element={<Admin />} />
                        <Route
                          path="/admin/projects"
                          element={<AdminProjects />}
                        />
                        <Route
                          path="/admin/projects/preview/:id"
                          element={<AdminProjectPreview />}
                        />
                        <Route
                          path="/admin/courses"
                          element={<AdminCourses />}
                        />
                        <Route
                          path="/admin/achievements"
                          element={<AdminAchievements />}
                        />
                        <Route path="/admin" element={<Admin />} />
                        <Route path="/academy" element={<AcademyHome />} />
                        <Route
                          path="/academy/delete-account"
                          element={<AcademyDeleteAccount />}
                        />
                        <Route
                          path="/academy/privacy"
                          element={<AcademyPrivacy />}
                        />
                        <Route
                          path="/academy/login"
                          element={<AcademyLogin />}
                        />
                        <Route
                          path="/academy/signup"
                          element={<AcademySignup />}
                        />
                        <Route
                          path="/academy/reset-password"
                          element={<AcademyResetPassword />}
                        />
                        <Route
                          path="/academy/forgot-password"
                          element={<AcademyForgotPassword />}
                        />
                        <Route path="/academy/faq" element={<AcademyFaq />} />
                        <Route element={<AcademyGuard />}>
                          <Route element={<AcademyStudentGuard />}>
                            <Route element={<AcademyStudentLayout />}>
                            <Route
                              path="/academy/dashboard"
                              element={<AcademyDashboard />}
                            />
                            <Route
                              path="/academy/courses"
                              element={<AcademyCourses />}
                            />
                            <Route
                              path="/academy/lessons"
                              element={<AcademyLessons />}
                            />
                            <Route
                              path="/academy/lessons/:id"
                              element={<AcademyLesson />}
                            />
                            <Route
                              path="/academy/practice"
                              element={<AcademyPractice />}
                            />
                            <Route
                              path="/academy/terminal/python"
                              element={<AcademyPythonTerminal />}
                            />
                            <Route
                              path="/academy/terminal/cpp"
                              element={<AcademyCppTerminal />}
                            />
                            <Route
                              path="/academy/assignments"
                              element={<AcademyAssignments />}
                            />
                            <Route
                              path="/academy/assignments/:id"
                              element={<AcademyAssignment />}
                            />
                            <Route
                              path="/academy/capstone"
                              element={<AcademyCapstone />}
                            />
                            <Route
                              path="/academy/certificates"
                              element={<AcademyCertificates />}
                            />
                            <Route
                              path="/academy/progress"
                              element={<AcademyProgress />}
                            />
                            <Route
                              path="/academy/leaderboard"
                              element={<AcademyLeaderboard />}
                            />
                            <Route
                              path="/academy/notifications"
                              element={<AcademyNotifications />}
                            />
                            <Route
                              path="/academy/messages"
                              element={<AcademyDirectMessages />}
                            />
                            <Route
                              path="/academy/live"
                              element={<AcademyLiveRoom />}
                            />
                            <Route
                              path="/academy/profile"
                              element={<AcademyProfile />}
                            />
                            <Route
                              path="/academy/achievements"
                              element={<Navigate to="/academy/progress" replace />}
                            />
                            <Route
                              path="/academy/materials"
                              element={<AcademyMaterials />}
                            />
                            <Route
                              path="/academy/exams"
                              element={<AcademyExams />}
                            />
                            </Route>
                          </Route>
                        </Route>
                        <Route element={<AcademyGuard />}>
                          <Route element={<AcademySchoolAdminGuard />}>
                            <Route
                              element={
                                <AcademyLayout workspace="school-admin" />
                              }
                            >
                              <Route
                                path="/academy/school-admin"
                                element={<AcademySchoolAdminDashboard />}
                              />
                              <Route
                                path="/academy/school-admin/messages"
                                element={<AcademyDirectMessages />}
                              />
                              <Route
                                path="/academy/school-admin/leaderboard"
                                element={<AcademyLeaderboard />}
                              />
                            </Route>
                          </Route>
                        </Route>
                        <Route element={<AcademyTeacherGuard />}>
                          <Route element={<AcademyTeacherLayout />}>
                            <Route
                              path="/academy/teacher"
                              element={<AcademyTeacherDashboard />}
                            />
                            <Route
                              path="/academy/teacher/students"
                              element={<AcademyTeacherStudents />}
                            />
                            <Route
                              path="/academy/teacher/signups"
                              element={<AcademyTeacherSignups />}
                            />
                            <Route
                              path="/academy/teacher/courses"
                              element={<AcademyTeacherCourses />}
                            />
                            <Route
                              path="/academy/teacher/lessons"
                              element={<AcademyTeacherLessons />}
                            />
                            <Route
                              path="/academy/teacher/analytics"
                              element={<AcademyTeacherAnalytics />}
                            />
                            <Route
                              path="/academy/teacher/leaderboard"
                              element={<AcademyLeaderboard />}
                            />
                            <Route
                              path="/academy/teacher/classes"
                              element={<AcademyTeacherClasses />}
                            />
                            <Route
                              path="/academy/teacher/assignments"
                              element={<AcademyTeacherAssignments />}
                            />
                          </Route>
                        </Route>
                        <Route element={<AcademyGraderGuard />}>
                          <Route element={<AcademyLayout workspace="grader" />}>
                            <Route
                              path="/academy/grading"
                              element={<AcademyTeacherSubmissions />}
                            />
                            <Route
                              path="/academy/grading/capstones"
                              element={<AcademyAdminCapstones />}
                            />
                            <Route
                              path="/academy/teacher/submissions"
                              element={<Navigate to="/academy/grading" replace />}
                            />
                          </Route>
                        </Route>
                        <Route element={<AcademyAdminGuard />}>
                          <Route element={<AcademyAdminLayout />}>
                            <Route
                              path="/academy/admin"
                              element={<AcademyAdminDashboard />}
                            />
                            <Route
                              path="/academy/admin/dashboard"
                              element={<AcademyAdminDashboard />}
                            />
                            <Route
                              path="/academy/admin/previews/:courseSlug"
                              element={<AcademyAdminCoursePreview />}
                            />
                            <Route
                              path="/academy/admin/content"
                              element={<AcademyAdminContent />}
                            />
                            <Route
                              path="/academy/admin/students"
                              element={<AcademyAdminStudents />}
                            />
                            <Route
                              path="/academy/admin/registrations"
                              element={<AcademyAdminRegistrations />}
                            />
                            <Route
                              path="/academy/admin/notifications"
                              element={<AcademyNotifications />}
                            />
                            <Route
                              path="/academy/admin/messages"
                              element={<AcademyDirectMessages />}
                            />
                            <Route
                              path="/academy/admin/students/:studentId"
                              element={<AcademyAdminStudentProfile />}
                            />
                            <Route
                              path="/academy/admin/access"
                              element={<AcademyAdminAccess />}
                            />
                            <Route
                              path="/academy/admin/levels"
                              element={<AcademyAdminLevels />}
                            />
                            <Route
                              path="/academy/admin/courses"
                              element={<AcademyTeacherCourses />}
                            />
                            <Route
                              path="/academy/admin/courses/:courseId"
                              element={<AcademyTeacherCourses />}
                            />
                            <Route
                              path="/academy/admin/lessons"
                              element={<AcademyTeacherLessons />}
                            />
                            <Route
                              path="/academy/admin/lessons/:lessonId"
                              element={<AcademyTeacherLessons />}
                            />
                            <Route
                              path="/academy/admin/practice"
                              element={<AcademyAdminPractice />}
                            />
                            <Route
                              path="/academy/admin/assignments"
                              element={<AcademyTeacherAssignments />}
                            />
                            <Route
                              path="/academy/admin/assignments/:assignmentId"
                              element={<AcademyTeacherAssignments />}
                            />
                            <Route
                              path="/academy/admin/projects"
                              element={<AcademyAdminProjects />}
                            />
                            <Route
                              path="/academy/admin/schedule"
                              element={<AcademyTeacherClasses />}
                            />
                            <Route
                              path="/academy/admin/submissions"
                              element={<AcademyTeacherSubmissions />}
                            />
                            <Route
                              path="/academy/admin/submissions/:submissionId"
                              element={<AcademyTeacherSubmissions />}
                            />
                            <Route
                              path="/academy/admin/capstones"
                              element={<AcademyAdminCapstones />}
                            />
                            <Route
                              path="/academy/admin/exams"
                              element={<AcademyAdminExamBuilder />}
                            />
                            <Route
                              path="/academy/admin/exam-results"
                              element={<AcademyAdminExamResults />}
                            />
                            <Route
                              path="/academy/admin/question-bank"
                              element={<AcademyAdminQuestionBank />}
                            />
                            <Route
                              path="/academy/admin/materials"
                              element={<AcademyAdminMaterials />}
                            />
                            <Route
                              path="/academy/admin/live"
                              element={<AcademyLiveRoom />}
                            />
                            <Route
                              path="/academy/admin/leaderboard"
                              element={<AcademyLeaderboard />}
                            />
                            <Route
                              path="/academy/admin/leaderboard-settings"
                              element={<AcademyLeaderboardSettings />}
                            />
                            <Route
                              path="/academy/admin/analytics"
                              element={<AcademyTeacherAnalytics />}
                            />
                            <Route
                              path="/academy/admin/settings"
                              element={<AcademyAdminAccess settingsPage />}
                            />
                          </Route>
                        </Route>
                        <Route path="*" element={<NotFound />} />
                      </Routes>
                    </Suspense>
                    </ErrorBoundary>
                  </main>
                  {isPublicRoute && (
                    <Suspense fallback={null}>
                      <Footer />
                    </Suspense>
                  )}
                </Loader>
                 <PWAInstallPrompt />
          </div>
        </MotionWrapper>
      </ThemeProvider>
    </HelmetProvider>
  );
}

const PUBLIC_ACADEMY_ROUTES = new Set([
  "/academy/faq",
  "/academy/delete-account",
  "/academy/privacy",
]);

const isPublicAcademyPage = (pathname) =>
  PUBLIC_ACADEMY_ROUTES.has(pathname.replace(/\/+$/, "") || "/academy");

function App() {
  const { pathname } = useLocation();
  const isAcademyRoute = pathname.startsWith("/academy");
  useAcademyBranding(isAcademyRoute);
  const needsFirebaseAuth =
    pathname.startsWith("/admin") ||
    pathname.replace(/\/+$/, "").startsWith("/courses/");
  const app = <AppShell />;

  const needsAcademyAuth = isAcademyRoute && !isPublicAcademyPage(pathname);

  return (
    <Suspense fallback={<PageLoader />}>
      {needsAcademyAuth ? (
        <AcademyAuthProvider>{app}</AcademyAuthProvider>
      ) : needsFirebaseAuth ? (
        <AuthProvider>{app}</AuthProvider>
      ) : (
        app
      )}
    </Suspense>
  );
}

export default App;
