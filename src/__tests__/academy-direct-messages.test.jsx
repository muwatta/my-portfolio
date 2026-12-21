import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";

const directMessageMocks = vi.hoisted(() => ({
  getContacts: vi.fn(),
  getMessages: vi.fn(),
  markRead: vi.fn(),
  send: vi.fn(),
  auth: {
    user: { id: "student-1" },
    isStudent: true,
    isAdmin: false,
    isSchoolAdmin: false,
  },
}));

const childSafetyMocks = vi.hoisted(() => ({
  status: {
    age_status: "13_or_older",
    can_use_direct_messages: true,
  },
  loading: false,
  acknowledging: false,
  error: "",
  acknowledge: vi.fn(),
}));

vi.mock("../hooks/useAcademyAuth", () => ({
  useAcademyAuth: () => directMessageMocks.auth,
}));

vi.mock("../hooks/useAcademyChildSafety", () => ({
  useAcademyChildSafety: () => childSafetyMocks,
}));

vi.mock("../lib/academyDirectMessages", () => ({
  getAcademyDirectMessageContacts: (...args) =>
    directMessageMocks.getContacts(...args),
  getAcademyDirectMessages: (...args) =>
    directMessageMocks.getMessages(...args),
  markAcademyDirectMessagesRead: (...args) =>
    directMessageMocks.markRead(...args),
  sendAcademyDirectMessage: (...args) => directMessageMocks.send(...args),
}));

vi.mock("../lib/supabase", () => ({ supabase: null }));

import AcademyDirectMessages from "../pages/AcademyDirectMessages";

const superadmin = {
  contact_id: "admin-1",
  display_name: "Academy Superadmin",
  email: "admin@example.test",
  school_name: null,
  is_superadmin: true,
  unread_count: 0,
};

describe("student direct messages", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    childSafetyMocks.status = {
      age_status: "13_or_older",
      can_use_direct_messages: true,
    };
    childSafetyMocks.loading = false;
    childSafetyMocks.error = "";
    directMessageMocks.auth = {
      user: { id: "student-1" },
      isStudent: true,
      isAdmin: false,
      isSchoolAdmin: false,
    };
    directMessageMocks.getContacts.mockResolvedValue({
      data: [superadmin],
      error: null,
    });
    directMessageMocks.getMessages.mockResolvedValue({ data: [], error: null });
    directMessageMocks.markRead.mockResolvedValue({ error: null });
    directMessageMocks.send.mockResolvedValue({
      data: {
        id: "message-1",
        sender_id: "student-1",
        recipient_id: "admin-1",
        body: "Please help me.",
        created_at: "2026-10-19T10:00:00.000Z",
      },
      error: null,
    });
  });

  it("lets a school administrator start a conversation with an assigned-school student", async () => {
    directMessageMocks.auth = {
      user: { id: "school-admin-1" },
      isStudent: false,
      isAdmin: false,
      isSchoolAdmin: true,
    };
    directMessageMocks.getContacts.mockResolvedValue({
      data: [
        {
          contact_id: "student-1",
          display_name: "A student with no prior conversation",
          school_name: "My School",
          is_superadmin: false,
          unread_count: 0,
        },
      ],
      error: null,
    });
    directMessageMocks.getMessages.mockResolvedValue({ data: [], error: null });

    render(
      <MemoryRouter initialEntries={["/academy/school-admin/messages"]}>
        <AcademyDirectMessages />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("button", {
        name: /A student with no prior conversation/,
      }),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("No messages yet. Start the conversation."),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/only see students in their own school/i),
    ).toBeInTheDocument();
  });

  it("shows only contacts returned for the student's own school", async () => {
    directMessageMocks.getContacts.mockResolvedValue({
      data: [
        superadmin,
        {
          contact_id: "school-admin-1",
          display_name: "My School Admin",
          school_name: "My School",
          is_superadmin: false,
          unread_count: 0,
        },
      ],
      error: null,
    });

    render(
      <MemoryRouter initialEntries={["/academy/messages"]}>
        <AcademyDirectMessages />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("heading", {
        name: "Message your Academy administrators",
      }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Academy Superadmin").length).toBeGreaterThan(0);
    expect(screen.getAllByText("My School Admin").length).toBeGreaterThan(0);
    expect(screen.queryByText("Another School Admin")).not.toBeInTheDocument();
  });

  it("lets a student without a school start with the superadmin", async () => {
    render(
      <MemoryRouter initialEntries={["/academy/messages"]}>
        <AcademyDirectMessages />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("button", { name: /Academy Superadmin/ }),
    ).toBeInTheDocument();
    expect(screen.queryByText("My School Admin")).not.toBeInTheDocument();
  });

  it("does not fetch or expose contacts until safety settings allow messaging", async () => {
    childSafetyMocks.status = {
      age_status: "unreviewed",
      can_use_direct_messages: false,
    };

    render(
      <MemoryRouter initialEntries={["/academy/messages"]}>
        <AcademyDirectMessages />
      </MemoryRouter>,
    );

    expect(
      await screen.findByText(/unavailable until your school administrator reviews/i),
    ).toBeInTheDocument();
    expect(directMessageMocks.getContacts).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: /Academy Superadmin/ })).not.toBeInTheDocument();
  });

  it("sends messages only to a contact supplied by the authorized inbox", async () => {
    render(
      <MemoryRouter initialEntries={["/academy/messages"]}>
        <AcademyDirectMessages />
      </MemoryRouter>,
    );

    fireEvent.change(await screen.findByLabelText("Message"), {
      target: { value: "Please help me." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));

    await waitFor(() =>
      expect(directMessageMocks.send).toHaveBeenCalledWith(
        "student-1",
        "admin-1",
        "Please help me.",
      ),
    );
    expect(await screen.findByText("Please help me.")).toBeInTheDocument();
  });
});

describe("direct message database policy", () => {
  const migration = readFileSync(
    "supabase/migrations/20261429000000_academy_direct_admin_messages.sql",
    "utf8",
  );
  const profileLoader = readFileSync("src/lib/academy.js", "utf8");
  const contactsMigration = readFileSync(
    "supabase/migrations/20261430000000_academy_direct_message_contacts.sql",
    "utf8",
  );

  it("checks student/admin school relationships inside RLS authorization", () => {
    expect(migration).toMatch(
      /sender\.role = 'student'[\s\S]*academy_school_admins[\s\S]*school_admin\.school_id = sender\.school_id/,
    );
    expect(migration).toMatch(
      /recipient\.role = 'student'[\s\S]*academy_school_admins[\s\S]*school_admin\.school_id = recipient\.school_id/,
    );
    expect(migration).toMatch(/student\.school_id = school_admin\.school_id/);
    expect(migration).toMatch(
      /sender_id = auth\.uid\(\)[\s\S]*academy_can_direct_message\(recipient_id\)/,
    );
    expect(migration).toMatch(
      /academy_can_direct_message\(recipient_id\)[\s\S]*academy_can_direct_message\(sender_id\)/,
    );
  });

  it("notifies the recipient with a direct link to the sender's inbox", () => {
    expect(migration).toMatch(
      /add constraint academy_notifications_type_check[\s\S]*'message'/,
    );
    expect(migration).toMatch(/message, related_user_id[\s\S]*new\.sender_id/);
    expect(migration).toMatch(/new\.recipient_id[\s\S]*new\.sender_id/);
    expect(profileLoader).toMatch(/related_user_id, read_at, created_at/);
  });

  it("lists authorized students even before a conversation exists", () => {
    expect(contactsMigration).toMatch(
      /from public\.academy_profiles student[\s\S]*student\.role = 'student'[\s\S]*academy_can_direct_message\(student\.id\)/,
    );
    expect(contactsMigration).toMatch(
      /left join public\.academy_direct_messages message/,
    );
    expect(contactsMigration).toMatch(
      /create or replace function public\.academy_direct_message_contacts/,
    );
  });

  it("marks a student as awaiting a class only when membership, enrollment, and course data show no assignment", () => {
    expect(profileLoader).toMatch(/studentsWithClasses = new Set/);
    expect(profileLoader).toMatch(
      /!classMembershipError &&\s*!enrollmentError &&\s*!studentsWithClasses\.has\(student\.id\) &&\s*!student\.current_course_id &&\s*!enrollmentByStudent\.has\(student\.id\)/,
    );
  });
});
