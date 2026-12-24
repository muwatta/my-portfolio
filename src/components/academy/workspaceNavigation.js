import { getStudentNavigation } from "./studentNavigation";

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
  { label: "Leaderboard scope", to: "/academy/admin/leaderboard-settings" },
  { label: "Settings", to: "/academy/admin/settings" },
];

const SCHOOL_ADMIN_LINKS = [
  { label: "School dashboard", to: "/academy/school-admin" },
  { label: "Learning space", to: "/academy/dashboard" },
  { label: "Leaderboard audit", to: "/academy/school-admin/leaderboard" },
  { label: "Messages", to: "/academy/school-admin/messages" },
];

export function getWorkspaceNavigation(workspace, terminalLanguage) {
  const navigationByWorkspace = {
    student: () => getStudentNavigation(terminalLanguage),
    teacher: () => TEACHER_LINKS,
    grader: () => GRADER_LINKS,
    admin: () => ADMIN_LINKS,
    "school-admin": () => SCHOOL_ADMIN_LINKS,
  };
  return Object.prototype.hasOwnProperty.call(navigationByWorkspace, workspace)
    ? navigationByWorkspace[workspace]()
    : [];
}
