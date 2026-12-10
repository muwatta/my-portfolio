import { Navigate, Outlet } from "react-router-dom";
import { useAcademyAuth } from "../../hooks/useAcademyAuth";
import AcademyAccessUnavailable from "./AcademyAccessUnavailable";
import AcademyLoadingScreen from "./AcademyLoadingScreen";

export default function AcademyStudentGuard() {
  const {
    isConfigured,
    initializing,
    isAdmin,
    isSchoolAdmin,
    isGrader,
  } = useAcademyAuth();

  if (!isConfigured) return <Navigate to="/academy/login" replace />;
  if (initializing) {
    return (
      <AcademyLoadingScreen
        title="Opening your learning space"
        subtitle="Loading your course and progress"
      />
    );
  }
  if (isAdmin === null || isSchoolAdmin === null || isGrader === null)
    return <AcademyAccessUnavailable />;
  if (isAdmin) return <Navigate to="/academy/admin" replace />;
  if (isGrader) return <Navigate to="/academy/grading" replace />;
  return <Outlet />;
}
