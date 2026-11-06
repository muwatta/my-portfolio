import { Navigate, Outlet } from "react-router-dom";
import { useAcademyAuth } from "../../hooks/useAcademyAuth";
import AcademyAccessUnavailable from "./AcademyAccessUnavailable";
import AcademyLoadingScreen from "./AcademyLoadingScreen";

export default function AcademyAdminGuard() {
  const { isConfigured, initializing, user, isAdmin } = useAcademyAuth();
  if (!isConfigured) return <Navigate to="/academy/login" replace />;
  if (initializing) {
    return (
      <AcademyLoadingScreen
        title="Checking administrator access"
        subtitle="Verifying your Academy permissions"
      />
    );
  }
  if (!user) return <Navigate to="/academy/login" replace />;
  if (isAdmin === null) return <AcademyAccessUnavailable />;
  if (!isAdmin) return <Navigate to="/academy/dashboard" replace />;
  return <Outlet />;
}
