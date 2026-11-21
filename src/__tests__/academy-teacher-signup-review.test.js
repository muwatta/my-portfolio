import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const migration = readFileSync(
  "supabase/migrations/20261435000000_academy_teacher_school_signup_review.sql",
  "utf8",
);
const edgeFunction = readFileSync(
  "supabase/functions/academy-admin-manage-user/index.ts",
  "utf8",
);
const accessPage = readFileSync("src/pages/AcademyAdminAccess.jsx", "utf8");
const teacherSignupPage = readFileSync(
  "src/pages/AcademyTeacherSignups.jsx",
  "utf8",
);
const adminStudents = readFileSync("src/pages/AcademyAdminStudents.jsx", "utf8");
const sharedRequests = readFileSync(
  "src/components/academy/AcademyStudentSignupRequests.jsx",
  "utf8",
);
const navigation = readFileSync(
  "src/components/academy/workspaceNavigation.js",
  "utf8",
);
const academyLibrary = readFileSync("src/lib/academy.js", "utf8");
const app = readFileSync("src/App.jsx", "utf8");

describe("school-scoped signup review", () => {
  it("requires superadmin-managed teacher-to-school assignments", () => {
    expect(migration).toMatch(/academy_teacher_schools[\s\S]*?user_id uuid primary key[\s\S]*?school_id uuid not null/);
    expect(migration).toMatch(/if not public\.academy_is_admin\(\) then[\s\S]*?Primary administrator access required/);
    expect(migration).toMatch(/profile\.role = 'teacher'/);
    expect(migration).toMatch(/on conflict \(user_id\) do update[\s\S]*?school_id = excluded\.school_id[\s\S]*?assigned_by = excluded\.assigned_by/);
    expect(migration).toMatch(/if target_role <> 'teacher' then[\s\S]*?delete from public\.academy_teacher_schools/);
    expect(accessPage).toMatch(/setAcademyTeacherSignupSchool/);
    expect(accessPage).toMatch(/Teachers can review signup requests for this school only/);
  });

  it("filters reads and checks approval/rejection against the assigned school server-side", () => {
    expect(edgeFunction).toMatch(/academy_teacher_schools/);
    expect(edgeFunction).toMatch(/academy_school_admins/);
    expect(edgeFunction).toMatch(/\.eq\("is_active", true\)/);
    expect(edgeFunction).toMatch(/query = query\.eq\("school_id", assignedSignupSchoolId\)/);
    expect(edgeFunction).toMatch(/rejection = rejection\.eq\("school_id", assignedSignupSchoolId\)/);
    expect(edgeFunction).toMatch(/claim = claim\.eq\("school_id", assignedSignupSchoolId\)/);
    expect(edgeFunction).toMatch(/pendingRequest\.school_id !== assignedSignupSchoolId/);
    expect(edgeFunction).toMatch(/scopedRequest[\s\S]*?That request is not available in your assigned school/);
    expect(edgeFunction).toMatch(/Only the primary administrator can create student accounts manually/);
  });

  it("exposes shared signup review to superadmins, assigned teachers, and school admins", () => {
    expect(adminStudents).toMatch(/isAdmin && \([\s\S]*?<AcademyStudentSignupRequests/);
    expect(teacherSignupPage).toMatch(/<AcademyStudentSignupRequests/);
    expect(navigation).toMatch(/Student signups.*\/academy\/teacher\/signups/);
    expect(app).toMatch(/path="\/academy\/teacher\/signups"[\s\S]*?AcademyTeacherSignups/);
    expect(sharedRequests).toMatch(/Approve and create account/);
    expect(sharedRequests).toMatch(/Reject request/);
  });

  it("does not show waiting-for-class status when course or enrollment already exists", () => {
    expect(academyLibrary).toMatch(
      /!classMembershipError &&\s*!enrollmentError &&\s*!studentsWithClasses\.has\(student\.id\) &&\s*!student\.current_course_id &&\s*!enrollmentByStudent\.has\(student\.id\)/,
    );
  });

  it("adds a clear filtered student overview and request management controls", () => {
    const adminStudents = readFileSync(
      "src/pages/AcademyAdminStudents.jsx",
      "utf8",
    );
    expect(adminStudents).toMatch(/aria-label="Student overview"/);
    expect(adminStudents).toMatch(/aria-label="Student search and filters"/);
    expect(adminStudents).toMatch(/min-w-\[1280px\]/);
  });
});
