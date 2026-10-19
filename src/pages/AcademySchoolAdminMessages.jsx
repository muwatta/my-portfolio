import AcademyLayout from "../components/academy/AcademyLayout";
import AcademyDirectMessages from "./AcademyDirectMessages";

export default function AcademySchoolAdminMessages() {
  return (
    <AcademyLayout
      workspace="school-admin"
      aboveOutlet={<AcademyDirectMessages />}
    />
  );
}
