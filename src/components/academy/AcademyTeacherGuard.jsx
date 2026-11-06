import { Navigate, Outlet } from "react-router-dom";
import { useAcademyAuth } from "../../hooks/useAcademyAuth";
import AcademyAccessUnavailable from "./AcademyAccessUnavailable";
import AcademyLoadingScreen from "./AcademyLoadingScreen";

export default function AcademyTeacherGuard() {
  const {
    isConfigured,
    initializing,
    user,
    isTeacher,
    isAdmin,
    isSchoolAdmin,
  } = useAcademyAuth();
  if (!isConfigured) return <Navigate to="/academy/login" replace />;
  if (initializing)
    return (
      <AcademyLoadingScreen
        title="Checking teaching access"
        subtitle="Loading your classes and learners"
      />
    );
  if (!user)
    return <Navigate to="/academy/login" replace />;
  if (isAdmin === null || isSchoolAdmin === null)
    return <AcademyAccessUnavailable />;
  if (!isTeacher && !isAdmin)
    return <Navigate to="/academy/dashboard" replace />;
  return <Outlet />;
}
