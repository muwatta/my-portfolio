import AcademyStudentSignupRequests from "../components/academy/AcademyStudentSignupRequests";

export default function AcademyTeacherSignups() {
  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-cyan-600 dark:text-cyan-300">
          Teacher workspace
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">
          Student signups
        </h1>
        <p className="mt-2 max-w-2xl text-slate-600 dark:text-slate-300">
          Review signup requests for the school assigned to you. You will not
          see requests from other schools.
        </p>
      </header>
      <AcademyStudentSignupRequests scopeLabel="Assigned school" />
    </div>
  );
}
