import {
  FiActivity,
  FiAward,
  FiBell,
  FiBookOpen,
  FiClipboard,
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
    label: "Practice",
    to: "/academy/practice",
    icon: FiTerminal,
    quickAccess: true,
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
