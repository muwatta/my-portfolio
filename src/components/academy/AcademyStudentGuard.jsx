import { Navigate, Outlet } from "react-router-dom";
import { useAcademyAuth } from "../../hooks/useAcademyAuth";
import AcademyAccessUnavailable from "./AcademyAccessUnavailable";
import AcademyLoadingScreen from "./AcademyLoadingScreen";

export default function AcademyStudentGuard() {
  const { initializing, isAdmin, isSchoolAdmin } = useAcademyAuth();
  if (initializing) {
    return (
      <AcademyLoadingScreen
        title="Opening your learning space"
        subtitle="Loading your course and progress"
      />
    );
  }
  if (isAdmin === null || isSchoolAdmin === null) {
    return <AcademyAccessUnavailable />;
  }
  if (isAdmin) return <Navigate to="/academy/admin" replace />;
  return <Outlet />;
}
