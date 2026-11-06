import { Navigate, Outlet } from "react-router-dom";
import { useAcademyAuth } from "../../hooks/useAcademyAuth";
import AcademyAccessUnavailable from "./AcademyAccessUnavailable";
import AcademyLoadingScreen from "./AcademyLoadingScreen";

export default function AcademySchoolAdminGuard() {
  const { isConfigured, initializing, user, isSchoolAdmin } = useAcademyAuth();
  if (!isConfigured) return <Navigate to="/academy/login" replace />;
  if (initializing) {
    return (
      <AcademyLoadingScreen
        title="Checking school access"
        subtitle="Verifying your school administrator permissions"
      />
    );
  }
  if (!user) return <Navigate to="/academy/login" replace />;
  if (isSchoolAdmin === null) return <AcademyAccessUnavailable />;
  if (!isSchoolAdmin) return <Navigate to="/academy/dashboard" replace />;
  return <Outlet />;
}
