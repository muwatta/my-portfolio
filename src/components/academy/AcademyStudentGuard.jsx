import { Outlet } from "react-router-dom";
import { useAcademyAuth } from "../../hooks/useAcademyAuth";
import AcademyLoadingScreen from "./AcademyLoadingScreen";

export default function AcademyStudentGuard() {
  const { initializing } = useAcademyAuth();
  if (initializing) {
    return (
      <AcademyLoadingScreen
        title="Opening your learning space"
        subtitle="Loading your course and progress"
      />
    );
  }
  return <Outlet />;
}
