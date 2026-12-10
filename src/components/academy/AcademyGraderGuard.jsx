import { Navigate, Outlet } from "react-router-dom";
import { useAcademyAuth } from "../../hooks/useAcademyAuth";
import AcademyAccessUnavailable from "./AcademyAccessUnavailable";
import AcademyLoadingScreen from "./AcademyLoadingScreen";

export default function AcademyGraderGuard() {
  const { isConfigured, initializing, user, isGrader } = useAcademyAuth();

  if (!isConfigured) return <Navigate to="/academy/login" replace />;
  if (initializing) {
    return <AcademyLoadingScreen title="Checking grading access" />;
  }
  if (!user) return <Navigate to="/academy/login" replace />;
  if (isGrader === null) return <AcademyAccessUnavailable />;
  return isGrader ? <Outlet /> : <Navigate to="/academy/login" replace />;
}
