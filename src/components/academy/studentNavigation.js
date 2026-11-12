import {
  FiActivity,
  FiAward,
  FiBell,
  FiBookOpen,
  FiClipboard,
  FiCode,
  FiFileText,
  FiHome,
  FiLayers,
  FiMessageCircle,
  FiTerminal,
  FiUser,
} from "react-icons/fi";

export const STUDENT_NAVIGATION = [
  {
    label: "Home",
    to: "/academy/dashboard",
    icon: FiHome,
    end: true,
    quickAccess: true,
  },
  {
    label: "Learn",
    to: "/academy/lessons",
    icon: FiBookOpen,
    quickAccess: true,
  },
  {
    label: "Practice Lab",
    to: "/academy/practice",
    icon: FiTerminal,
    quickAccess: true,
  },
  {
    label: "Python Terminal",
    to: "/academy/terminal/python",
    icon: FiCode,
    quickAccess: false,
  },
  {
    label: "Assignments",
    to: "/academy/assignments",
    icon: FiClipboard,
    quickAccess: true,
  },
  {
    label: "Progress",
    to: "/academy/progress",
    icon: FiActivity,
    quickAccess: true,
  },
  {
    label: "Final projects",
    to: "/academy/capstone",
    icon: FiAward,
    quickAccess: false,
  },
  {
    label: "Certificates",
    to: "/academy/certificates",
    icon: FiAward,
    quickAccess: false,
  },
  {
    label: "Messages",
    to: "/academy/messages",
    icon: FiMessageCircle,
    quickAccess: false,
  },
  {
    label: "Notifications",
    to: "/academy/notifications",
    icon: FiBell,
    quickAccess: false,
  },
  {
    label: "Profile",
    to: "/academy/profile",
    icon: FiUser,
    quickAccess: false,
  },
  {
    label: "Courses",
    to: "/academy/courses",
    icon: FiLayers,
    quickAccess: false,
  },
  {
    label: "Materials",
    to: "/academy/materials",
    icon: FiBookOpen,
    quickAccess: false,
  },
  {
    label: "Tests",
    to: "/academy/exams",
    icon: FiFileText,
    quickAccess: false,
  },
  {
    label: "Leaderboard",
    to: "/academy/leaderboard",
    icon: FiAward,
    quickAccess: false,
  },
];

export function getStudentNavigation(language) {
  const normalizedLanguage = String(language ?? "").toLowerCase();
  if (normalizedLanguage === "cpp" || normalizedLanguage === "c++") {
    return STUDENT_NAVIGATION.map((item) =>
      item.to === "/academy/terminal/python"
        ? {
            ...item,
            label: "C++ Terminal",
            to: "/academy/terminal/cpp",
          }
        : item,
    );
  }

  if (normalizedLanguage === "python") return STUDENT_NAVIGATION;

  return STUDENT_NAVIGATION.filter(
    (item) => item.to !== "/academy/terminal/python",
  );
}
