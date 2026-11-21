import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const migration = readFileSync(
  "supabase/migrations/20261448000000_academy_staff_identity_and_account_repair.sql",
  "utf8",
);
const loginFunction = readFileSync(
  "supabase/functions/academy-registration-login/index.ts",
  "utf8",
);
const manageFunction = readFileSync(
  "supabase/functions/academy-admin-manage-user/index.ts",
  "utf8",
);
const authContext = readFileSync("src/context/AcademyAuthContext.jsx", "utf8");
const accessPage = readFileSync("src/pages/AcademyAdminAccess.jsx", "utf8");
const studentsPage = readFileSync("src/pages/AcademyAdminStudents.jsx", "utf8");
const profilePage = readFileSync("src/pages/AcademyProfile.jsx", "utf8");

describe("manual staff identity", () => {
  it("generates unique, bounded staff IDs in the database", () => {
    expect(migration).toMatch(/staff_number text not null unique/);
    expect(migration).toMatch(/ATE-S-\[0-9\]\{6\}/);
    expect(migration).toMatch(/nextval\('public\.academy_staff_number_seq'\)/);
    expect(migration).toMatch(/next_number > 999999/);
  });

  it("allows only the primary admin account-management path to provision staff", () => {
    const creation = manageFunction.slice(
      manageFunction.indexOf('if (action === "create_staff")'),
      manageFunction.indexOf('if (action === "create_student")'),
    );
    expect(manageFunction).toMatch(/else if \(!isAdmin\)/);
    expect(creation).toMatch(/@staff\.algorise\.invalid/);
    expect(creation).toMatch(/role: "teacher"/);
    expect(creation).toMatch(/email: null/);
    expect(creation).toMatch(/academy_staff_accounts/);
    expect(creation).not.toMatch(/input\.email/);
    expect(manageFunction).toMatch(/app_metadata: \{ academy_account_type: "staff" \}/);
    expect(migration).toMatch(/raw_app_meta_data ->> 'academy_account_type' = 'staff'[\s\S]*?role = 'teacher'[\s\S]*?return new/);
  });

  it("supports staff ID sign-in without exposing the internal email", () => {
    expect(loginFunction).toMatch(/ATE-S-\\d\{6\}/);
    expect(loginFunction).toMatch(/from\("academy_staff_accounts"\)/);
    expect(loginFunction).toMatch(/signInWithPassword/);
    expect(authContext).toMatch(/ATE-\(\?:\\d\{2\}-\\d\{3\}\|S-\\d\{6\}\)/);
    expect(profilePage).toMatch(/staff\.algorise\.invalid/);
    expect(profilePage).toMatch(/Sign in with your staff ID/);
  });

  it("resets passwords instead of retrieving them and supports later email edits", () => {
    expect(manageFunction).toMatch(/patch\.password = password/);
    expect(manageFunction).toMatch(/updateUserById\(target, patch\)/);
    expect(accessPage).toMatch(/Passwords cannot be recovered/);
    expect(accessPage).toMatch(/Edit email \/ reset password/);
  });
});

describe("duplicate identity and account deletion protection", () => {
  it("flags normalized same-name students at the same school for admin review", () => {
    expect(migration).toMatch(/possible_duplicate_of uuid/);
    expect(migration).toMatch(/academy_flag_possible_duplicate_student/);
    expect(migration).toMatch(/regexp_replace\(btrim\(profile\.display_name\)/);
    expect(manageFunction).toMatch(/possible_duplicate_override/);
    expect(studentsPage).toMatch(/Possible duplicate/);
    expect(manageFunction).toMatch(/same name is already recorded at this school/);
  });

  it("removes restrictive public foreign keys to auth users without dropping their records", () => {
    expect(migration).toMatch(/constraint_row\.confrelid = 'auth\.users'::regclass/);
    expect(migration).toMatch(/constraint_row\.confdeltype in \('a', 'r'\)/);
    expect(migration).toMatch(/delete_action := 'SET NULL'/);
    expect(migration).toMatch(/'student_id',[\s\S]*?'owner_id'[\s\S]*?delete_action := 'CASCADE'/);
  });
});
