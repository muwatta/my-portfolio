import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";

const api = vi.hoisted(() => ({
  getAcademyLessons: vi.fn(),
  getAcademyExercises: vi.fn(),
  getAcademyPracticeQuestionCounts: vi.fn(),
  getAcademyExerciseFeedback: vi.fn(),
  getLatestIncompleteAcademyPracticeSession: vi.fn(),
  generateAcademyPracticeSession: vi.fn(),
  getAcademyLesson: vi.fn(),
  markLessonComplete: vi.fn(),
  getNextAcademyLesson: vi.fn(),
  submitObjectiveAnswer: vi.fn(),
}));
const offlineState = vi.hoisted(() => ({ records: {}, lessonPacks: {} }));
const SESSION_ID = "d6487ba2-aaf0-4dc7-a9ad-8cb6c663bfac";

vi.mock("../hooks/useAcademyAuth", () => ({
  useAcademyAuth: () => ({ user: { id: "student-1" } }),
}));

vi.mock("../hooks/useNetworkStatus", () => ({
  useNetworkStatus: () => ({ online: true, slow: false }),
}));

vi.mock("../lib/academy", () => api);

vi.mock("../lib/academyOffline", () => ({
  fetchWithOfflineFallback: async ({ userId, id, fetcher }) => {
    if (navigator.onLine) return { ...(await fetcher()), offline: false };
    const data = offlineState.records[`${userId}:${id}`]?.data ?? null;
    return data
      ? { data, error: null, configured: true, offline: true }
      : {
          data: null,
          error: new Error("This content has not been downloaded for offline use."),
          configured: true,
          offline: true,
        };
  },
  getAcademyLessonPack: vi.fn(async (userId, lessonId) =>
    offlineState.lessonPacks[`${userId}:${lessonId}`] ?? null,
  ),
  getOfflineNextLesson: vi.fn(async () => ({
    lesson: null,
    found: false,
    unlocked: false,
  })),
  saveOptimisticAcademyLessonProgress: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("../lib/offlineStore", () => ({
  OFFLINE_STORES: { exercises: "exercises", drafts: "drafts" },
  getOfflineRecord: vi.fn(async (store, userId, id) => {
    return offlineState.records[`${userId}:${id}`]?.data ?? null;
  }),
  putOfflineRecord: vi.fn(async (store, userId, id, data) => {
    offlineState.records[`${userId}:${id}`] = { id, data };
  }),
}));

vi.mock("../lib/academySync", () => ({
  classifyAcademySyncFailure: (error) => ({
    permanent: Number(error?.status) >= 400 && Number(error?.status) < 500,
  }),
  createAcademyOperationId: vi.fn(() => "lesson-complete-operation"),
  enqueueAcademyOperation: vi.fn(),
  requestAcademyOperationSync: vi.fn(async () => ({ status: "synced" })),
}));

vi.mock("../lib/utils", () => ({
  friendlyError: (error, fallback) => error?.message || fallback,
}));

vi.mock("../components/academy/AcademyConnectionState", () => ({
  default: ({ loading, children }) =>
    loading ? <p>Loading</p> : <div>{children}</div>,
}));

vi.mock("../components/academy/ProtectedContent", () => ({
  default: ({ children }) => <>{children}</>,
}));

vi.mock("../components/academy/PythonEditor", () => ({
  default: ({ code, onCodeChange }) => (
    <textarea
      aria-label="Python code editor"
      value={code ?? ""}
      onChange={(event) => onCodeChange(event.target.value)}
    />
  ),
}));

vi.mock("../components/academy/CppEditor", () => ({
  default: ({ code, onCodeChange }) => (
    <textarea
      aria-label="C++ code editor"
      value={code ?? ""}
      onChange={(event) => onCodeChange(event.target.value)}
    />
  ),
}));

import AcademyPractice from "../pages/AcademyPractice";
import { enqueueAcademyOperation } from "../lib/academySync";

const EXERCISES = [
  {
    id: "quiz-1",
    lesson_id: "lesson-1",
    title: "Is Python interpreted?",
    instructions: "Choose true or false.",
    question_type: "true_false",
    choices: [],
    language: "python",
    difficulty: "beginner",
    academy_lessons: { title: "Python basics" },
  },
  {
    id: "code-1",
    lesson_id: "lesson-1",
    title: "Print a greeting",
    instructions: "Change the greeting.",
    question_type: "programming",
    starter_code: "print('Hello')",
    language: "python",
    difficulty: "beginner",
    academy_lessons: { title: "Python basics" },
  },
];

function renderPractice(
  entry = `/academy/practice?lesson=lesson-1&session=${SESSION_ID}&level=easy`,
) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/academy/practice" element={<AcademyPractice />} />
        <Route path="/academy/lessons/:id" element={<p>Task phase</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("AcademyPractice saved session", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    offlineState.records = {};
    offlineState.lessonPacks = {};
    Object.defineProperty(navigator, "onLine", {
      configurable: true,
      value: true,
    });
    api.generateAcademyPracticeSession.mockResolvedValue({
      data: { session_id: SESSION_ID, questions: EXERCISES },
      error: null,
    });
    api.getAcademyLessons.mockResolvedValue({
      data: [
        {
          id: "lesson-1",
          title: "Python basics",
          lesson_number: 1,
          status: "available",
          academy_weeks: {
            week_number: 1,
            academy_courses: { title: "Python for beginners", language: "python" },
          },
        },
      ],
      error: null,
      configured: true,
    });
    api.getAcademyExercises.mockResolvedValue({
      data: EXERCISES,
      error: null,
      configured: true,
    });
    api.getAcademyPracticeQuestionCounts.mockResolvedValue({
      data: { "lesson-1": 2 },
      error: null,
      configured: true,
    });
    api.getLatestIncompleteAcademyPracticeSession.mockResolvedValue({
      data: null,
      error: null,
      configured: true,
    });
    api.getAcademyLesson.mockResolvedValue({
      data: { tasks: [{ submission: null }] },
      error: null,
    });
    api.markLessonComplete.mockResolvedValue({ error: null });
    api.getNextAcademyLesson.mockResolvedValue({ data: null, error: null });
    api.submitObjectiveAnswer.mockResolvedValue({
      data: { score: 1, max_score: 1 },
      error: null,
    });
    api.getAcademyExerciseFeedback.mockResolvedValue({
      data: null,
      error: null,
    });
  });

  it("restores objective answers and code after reopening practice", async () => {
    const firstVisit = renderPractice();
    const trueChoice = await screen.findByRole("radio", { name: "true" });
    fireEvent.click(trueChoice);
    fireEvent.change(screen.getByRole("textbox", { name: "Python code editor" }), {
      target: { value: "print('Saved work')" },
    });

    await waitFor(() => {
      const savedKey = Object.keys(offlineState.records).find((key) =>
        key.startsWith(`student-1:practice:lesson-1:${SESSION_ID}`),
      );
      const saved = offlineState.records[savedKey]?.data;
      expect(saved?.answers["quiz-1"]).toBe("true");
      expect(saved?.codeDrafts["code-1"]).toBe("print('Saved work')");
    });
    firstVisit.unmount();

    renderPractice();
    expect(await screen.findByRole("radio", { name: "true" })).toBeChecked();
    await waitFor(() => {
      expect(
        screen.getByRole("textbox", { name: "Python code editor" }),
      ).toHaveValue("print('Saved work')");
    });
  });

  it("uses an idempotency key and clears the busy state on grading errors", async () => {
    api.submitObjectiveAnswer.mockResolvedValueOnce({
      data: null,
      error: Object.assign(
        new Error("Grading service rejected the answer."),
        { status: 422 },
      ),
    });
    renderPractice();
    fireEvent.click(await screen.findByRole("radio", { name: "true" }));
    fireEvent.click(screen.getAllByRole("button", { name: "Submit answer" })[0]);

    expect(
      await screen.findByText("Grading service rejected the answer."),
    ).toBeInTheDocument();
    expect(api.submitObjectiveAnswer).toHaveBeenCalledWith(
      "quiz-1",
      "true",
      expect.any(String),
    );
    expect(screen.getAllByRole("button", { name: "Submit answer" })[0]).toBeEnabled();
  });

  it("queues transient online grading failures with the original idempotency key", async () => {
    api.submitObjectiveAnswer.mockResolvedValueOnce({
      data: null,
      error: Object.assign(new Error("Service unavailable"), { status: 503 }),
    });
    renderPractice();
    fireEvent.click(await screen.findByRole("radio", { name: "true" }));
    fireEvent.click(screen.getAllByRole("button", { name: "Submit answer" })[0]);

    expect(await screen.findByText(/Provisional result/)).toBeInTheDocument();
    const [userId, operation] = enqueueAcademyOperation.mock.calls.at(-1);
    expect(userId).toBe("student-1");
    expect(operation).toMatchObject({
      type: "objective_answer",
      operationId: expect.any(String),
      payload: {
        lessonId: "lesson-1",
        exerciseId: "quiz-1",
        clientOperationId: operation.operationId,
      },
    });
  });

  it("creates a fresh session without loading hub-only counts when practice opens without a session id", async () => {
    renderPractice("/academy/practice?lesson=lesson-1");

    await screen.findByRole("radio", { name: "true" });
    expect(api.generateAcademyPracticeSession).toHaveBeenCalledWith(
      "lesson-1",
      expect.any(String),
    );
    expect(api.getAcademyPracticeQuestionCounts).not.toHaveBeenCalled();
  });

  it("uses the downloaded practice session offline and queues a provisional answer", async () => {
    Object.defineProperty(navigator, "onLine", {
      configurable: true,
      value: false,
    });
    offlineState.lessonPacks["student-1:lesson-1"] = {
      id: "lesson-1",
      unlockedAtDownload: true,
      practiceSessionId: SESSION_ID,
      academy_weeks: {
        academy_courses: { language: "python" },
      },
    };
    offlineState.records[`student-1:practice:lesson-1:${SESSION_ID}`] = {
      id: `practice:lesson-1:${SESSION_ID}`,
      data: [EXERCISES[0]],
    };

    renderPractice("/academy/practice?lesson=lesson-1");

    fireEvent.click(await screen.findByRole("radio", { name: "true" }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Submit answer" })).toBeEnabled(),
    );
    fireEvent.click(await screen.findByRole("button", { name: "Submit answer" }));

    expect(
      await screen.findByText(/Provisional result: your answer is saved on this device/i),
    ).toBeInTheDocument();
    expect(api.generateAcademyPracticeSession).not.toHaveBeenCalled();
    expect(api.submitObjectiveAnswer).not.toHaveBeenCalled();
    expect(enqueueAcademyOperation).toHaveBeenCalledWith(
      "student-1",
      expect.objectContaining({
        operationId: expect.any(String),
        type: "objective_answer",
        payload: expect.objectContaining({
          sessionId: SESSION_ID,
          exerciseId: "quiz-1",
          answer: "true",
        }),
      }),
    );

    offlineState.records[`student-1:practice:lesson-1:${SESSION_ID}`] = {
      id: `practice:lesson-1:${SESSION_ID}`,
      data: {
        answers: { "quiz-1": "true" },
        results: {
          "quiz-1": { passed: 1, score: 1, max_score: 1 },
        },
      },
    };
    window.dispatchEvent(
      new CustomEvent("academy-operation-synced", {
        detail: {
          userId: "student-1",
          type: "objective_answer",
          lessonId: "lesson-1",
          sessionId: SESSION_ID,
        },
      }),
    );

    expect(await screen.findByText(/Correct/)).toBeInTheDocument();
    expect(
      screen.queryByText(/Provisional result:/i),
    ).not.toBeInTheDocument();
  });

  it("shows a clear message when the pack has no cached practice set", async () => {
    Object.defineProperty(navigator, "onLine", {
      configurable: true,
      value: false,
    });
    offlineState.lessonPacks["student-1:lesson-1"] = {
      id: "lesson-1",
      unlockedAtDownload: true,
      practiceSessionId: SESSION_ID,
      academy_weeks: {
        academy_courses: { language: "python" },
      },
    };

    renderPractice();

    expect(
      await screen.findByText(/No cached practice set is available for this session/i),
    ).toBeInTheDocument();
    expect(api.generateAcademyPracticeSession).not.toHaveBeenCalled();
  });

  it("automatically mixes practice difficulty without showing a level chooser", async () => {
    renderPractice("/academy/practice?lesson=lesson-1");
    await screen.findByRole("radio", { name: "true" });

    expect(api.generateAcademyPracticeSession).toHaveBeenCalledWith(
      "lesson-1",
      expect.any(String),
    );
    expect(screen.getByText(/mixes easy, intermediate, and hard questions/)).toBeInTheDocument();
    expect(screen.queryByRole("radio", { name: /^Easy|^Intermediate|^Hard/ })).not.toBeInTheDocument();
  });

  it("continues loading saved sessions from links created before difficulty levels existed", async () => {
    renderPractice(`/academy/practice?lesson=lesson-1&session=${SESSION_ID}`);

    await screen.findByRole("radio", { name: "true" });
    expect(api.generateAcademyPracticeSession).toHaveBeenCalledWith(
      "lesson-1",
      SESSION_ID,
    );
    expect(screen.getByText(/mixes easy, intermediate, and hard questions/)).toBeInTheDocument();
  });

  it("shows the generation error instead of reporting an empty question bank", async () => {
    api.generateAcademyPracticeSession.mockResolvedValueOnce({
      data: null,
      error: new Error("No prepared practice questions or published PDF are available for this lesson."),
    });
    renderPractice();

    expect(
      await screen.findByText(
        "No prepared practice questions or published PDF are available for this lesson.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("No prepared questions are available")).not.toBeInTheDocument();
  });

  it("does not treat an empty generated response as a successful session", async () => {
    api.generateAcademyPracticeSession.mockResolvedValueOnce({
      data: { session_id: SESSION_ID, questions: [] },
      error: null,
    });
    renderPractice();

    expect(
      await screen.findByText("No practice questions are available for this lesson yet."),
    ).toBeInTheDocument();
    expect(api.generateAcademyPracticeSession).toHaveBeenCalledWith(
      "lesson-1",
      SESSION_ID,
    );
  });

  it("labels terminal-language practice accurately", async () => {
    api.getAcademyLessons.mockResolvedValueOnce({
      data: [
        {
          id: "lesson-1",
          academy_weeks: {
            academy_courses: { language: "shell" },
          },
        },
      ],
      error: null,
      configured: true,
    });
    api.generateAcademyPracticeSession.mockResolvedValueOnce({
      data: {
        session_id: SESSION_ID,
        questions: [{ ...EXERCISES[0], language: "shell" }],
      },
      error: null,
    });
    renderPractice();

    expect(
      await screen.findByRole("heading", { name: "Lesson practice · Terminal" }),
    ).toBeInTheDocument();
  });

  it("uses the enrolled lesson language when no questions load", async () => {
    api.getAcademyLessons.mockResolvedValueOnce({
      data: [
        {
          id: "lesson-1",
          academy_weeks: {
            academy_courses: { language: "cpp" },
          },
        },
      ],
      error: null,
      configured: true,
    });
    api.generateAcademyPracticeSession.mockResolvedValueOnce({
      data: null,
      error: new Error("No teacher-prepared practice questions are available."),
    });

    renderPractice();

    expect(
      await screen.findByRole("heading", { name: "Lesson practice · C++" }),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("No teacher-prepared practice questions are available."),
    ).toBeInTheDocument();
  });

  it("does not load practice for a lesson outside the student's active course", async () => {
    api.getAcademyLessons.mockResolvedValueOnce({
      data: [
        {
          id: "another-lesson",
          academy_weeks: {
            academy_courses: { language: "cpp" },
          },
        },
      ],
      error: null,
      configured: true,
    });

    renderPractice();

    expect(
      await screen.findByText(
        "This lesson is not part of your currently enrolled course. Open your lessons and choose a lesson from that course.",
      ),
    ).toBeInTheDocument();
    expect(api.generateAcademyPracticeSession).not.toHaveBeenCalled();
  });

  it("uses a saved session's prepared questions without reloading the general exercise list", async () => {
    renderPractice();

    await screen.findByRole("radio", { name: "true" });
    expect(api.generateAcademyPracticeSession).toHaveBeenCalledWith(
      "lesson-1",
      SESSION_ID,
    );
  });

  it("shuffles C++ practice answers and still grades the selected correct answer", async () => {
    const correctAnswer = "A physical sensor";
    api.generateAcademyPracticeSession.mockResolvedValueOnce({
      data: {
        session_id: SESSION_ID,
        questions: [
          {
            ...EXERCISES[0],
            id: "cpp-quiz",
            title: "Identify robot hardware",
            question_type: "multiple_choice",
            language: "cpp",
            choices: [
              correctAnswer,
              "A flowchart",
              "A variable name",
              "Written instructions",
            ],
            correct_answer: correctAnswer,
          },
        ],
      },
      error: null,
    });
    api.submitObjectiveAnswer.mockResolvedValueOnce({
      data: { score: 1, max_score: 1 },
      error: null,
    });
    const random = vi.spyOn(Math, "random").mockReturnValue(0);

    try {
      renderPractice();
      await screen.findByRole("radio", { name: new RegExp(correctAnswer) });
      const choices = screen
        .getAllByRole("radio")
        .filter((choice) =>
          [
            correctAnswer,
            "A flowchart",
            "A variable name",
            "Written instructions",
          ].includes(choice.value),
        );
      expect(choices.map((choice) => choice.value)).toEqual([
        "A flowchart",
        "A variable name",
        "Written instructions",
        correctAnswer,
      ]);

      fireEvent.click(choices[3]);
      fireEvent.click(screen.getByRole("button", { name: "Submit answer" }));

      expect(await screen.findByText("Task phase")).toBeInTheDocument();
      await waitFor(() =>
        expect(api.submitObjectiveAnswer).toHaveBeenCalledWith(
          "cpp-quiz",
          correctAnswer,
          expect.any(String),
        ),
      );
    } finally {
      random.mockRestore();
    }
  });

  it("uses numbered A-D quiz options and shows the protected explanation after grading", async () => {
    api.generateAcademyPracticeSession.mockResolvedValueOnce({
      data: {
        session_id: SESSION_ID,
        questions: [
          {
            ...EXERCISES[0],
            question_type: "multiple_choice",
            choices: ["A useful answer", "Another answer", "A third answer", "A fourth answer"],
          },
        ],
      },
      error: null,
    });
    api.submitObjectiveAnswer.mockResolvedValueOnce({
      data: { score: 0, max_score: 1, passed: 0 },
      error: null,
    });
    api.getAcademyExerciseFeedback.mockResolvedValueOnce({
      data: { explanation: "The lesson example shows why the first choice is correct." },
      error: null,
    });

    renderPractice();
    expect(await screen.findByText("Question 1 of 1")).toBeInTheDocument();
    const options = screen.getAllByRole("radio");
    expect(options).toHaveLength(4);
    expect(options.map((option) => option.parentElement.textContent.trim()[0])).toEqual([
      "A",
      "B",
      "C",
      "D",
    ]);
    fireEvent.click(options[0]);
    fireEvent.click(screen.getByRole("button", { name: "Submit answer" }));

    expect(await screen.findByText("Explanation")).toBeInTheDocument();
    expect(
      screen.getByText("The lesson example shows why the first choice is correct."),
    ).toBeInTheDocument();
    expect(screen.getByText(/Not correct\. Review the explanation below\./)).toBeInTheDocument();
    expect(api.getAcademyExerciseFeedback).toHaveBeenCalledWith("quiz-1");
  });

  it("shows a Practice Lab with lesson choices without the standalone terminal card", async () => {
    renderPractice("/academy/practice");

    expect(
      await screen.findByRole("heading", { name: "Practice Lab" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Choose a lesson" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Python basics" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Start lesson practice" })).toHaveAttribute(
      "href",
      "/academy/practice?lesson=lesson-1",
    );
    expect(screen.queryByRole("link", { name: "Open terminal" })).not.toBeInTheDocument();
    expect(api.getAcademyExercises).not.toHaveBeenCalled();
    expect(api.generateAcademyPracticeSession).not.toHaveBeenCalled();
  });

  it("offers to resume the latest unfinished practice session", async () => {
    api.getLatestIncompleteAcademyPracticeSession.mockResolvedValue({
      data: { id: SESSION_ID, lesson_id: "lesson-1" },
      error: null,
      configured: true,
    });

    renderPractice("/academy/practice");

    expect(
      await screen.findByRole("link", { name: "Resume practice" }),
    ).toHaveAttribute(
      "href",
      `/academy/practice?lesson=lesson-1&session=${SESSION_ID}`,
    );
  });

  it("automatically advances to the Task phase after passing the generated set", async () => {
    api.generateAcademyPracticeSession.mockResolvedValue({
      data: { session_id: SESSION_ID, questions: [EXERCISES[0]] },
      error: null,
    });
    renderPractice();
    fireEvent.click(await screen.findByRole("radio", { name: "true" }));
    fireEvent.click(screen.getByRole("button", { name: "Submit answer" }));

    expect(await screen.findByText("Task phase")).toBeInTheDocument();
    expect(api.getAcademyLesson).toHaveBeenCalledWith("lesson-1", "student-1");
  });
});
