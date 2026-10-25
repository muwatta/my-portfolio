import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  readTextBodyLimited,
  RequestBodyTooLargeError,
} from "../_shared/http.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Max-Age": "86400",
};
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAX_REQUEST_BYTES = 4096;
const MAX_QUESTION_COUNT = 5;
type PracticeDifficulty = "easy" | "intermediate" | "hard";

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Cache-Control": "no-store",
      "Content-Type": "application/json",
      "X-Content-Type-Options": "nosniff",
    },
  });

Deno.serve(async (request) => {
  if (request.method === "OPTIONS")
    return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "POST required." }, 405);

  const authorization = request.headers.get("Authorization");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!authorization) return json({ error: "Authentication required." }, 401);
  if (!supabaseUrl || !anonKey || !serviceKey)
    return json({ error: "Supabase is not configured." }, 500);

  let input: {
    lesson_id?: string;
    session_id?: string;
  };
  try {
    input = JSON.parse(await readTextBodyLimited(request, MAX_REQUEST_BYTES));
  } catch (error) {
    if (error instanceof RequestBodyTooLargeError)
      return json({ error: error.message }, 413);
    return json({ error: "Malformed JSON." }, 400);
  }
  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input) ||
    typeof input.lesson_id !== "string" ||
    !UUID_PATTERN.test(input.lesson_id) ||
    typeof input.session_id !== "string" ||
    !UUID_PATTERN.test(input.session_id)
  )
    return json({
      error: "A valid lesson_id and session_id are required.",
    }, 400);

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
  });
  const { data: authResult, error: authError } = await userClient.auth.getUser();
  if (authError || !authResult.user)
    return json({ error: "Authentication required." }, 401);

  const { data: unlocked, error: unlockError } =
    await userClient.rpc("academy_lesson_is_unlocked_for_student", {
      p_student_id: authResult.user.id,
      p_lesson_id: input.lesson_id,
    });
  if (unlockError)
    return json({ error: "Could not verify access to this lesson." }, 503);
  if (!unlocked) return json({ error: "This lesson is not available yet." }, 403);

  const serviceClient = createClient(supabaseUrl, serviceKey);
  const { data: existingSession, error: sessionReadError } = await serviceClient
    .from("academy_practice_sessions")
    .select("id, student_id, lesson_id")
    .eq("id", input.session_id)
    .maybeSingle();
  if (sessionReadError)
    return json({ error: "Could not load the practice session." }, 500);
  if (
    existingSession &&
    (existingSession.student_id !== authResult.user.id ||
      existingSession.lesson_id !== input.lesson_id)
  )
    return json({ error: "This practice session is not available." }, 409);

  let existingQuestionCount = 0;
  const existingQuestionKeys = new Set<string>();
  if (existingSession) {
    const existingQuestions = await readSessionQuestions(
      serviceClient,
      input.session_id,
    );
    if (existingQuestions.error)
      return json({ error: "Could not load saved practice questions." }, 500);
    if (existingQuestions.data.length === MAX_QUESTION_COUNT)
      return json({ session_id: input.session_id, questions: existingQuestions.data });
    if (existingQuestions.data.length > 0 && existingQuestions.data.length < MAX_QUESTION_COUNT) {
      existingQuestionCount = existingQuestions.data.length;
      for (const question of existingQuestions.data)
        existingQuestionKeys.add(questionIdentity(question));
    }
    if (existingQuestions.data.length > MAX_QUESTION_COUNT) {
      return json({ error: "This practice session contains an invalid number of questions." }, 409);
    }
  }
  const ensurePracticeSession = async () => {
    if (existingSession) return null;
    const { count, error: countError } = await serviceClient
      .from("academy_practice_sessions")
      .select("id", { count: "exact", head: true })
      .eq("student_id", authResult.user.id)
      .gte(
        "created_at",
        new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      );
    if (countError)
      return json({ error: "Could not prepare a practice session." }, 500);
    if ((count ?? 0) >= 10)
      return json({
        error:
          "You have reached today's limit for generating practice sets. Try again tomorrow.",
      }, 429);

    const { error: createSessionError } = await serviceClient
      .from("academy_practice_sessions")
      .insert({
        id: input.session_id,
        student_id: authResult.user.id,
        lesson_id: input.lesson_id,
      });
    if (createSessionError) {
      const { data: racedSession } = await serviceClient
        .from("academy_practice_sessions")
        .select("id, student_id, lesson_id")
        .eq("id", input.session_id)
        .maybeSingle();
      if (
        racedSession?.student_id !== authResult.user.id ||
        racedSession?.lesson_id !== input.lesson_id
      )
        return json({ error: "Could not create the practice session." }, 409);
    }
    return null;
  };

  const { data: preparedQuestions, error: preparedQuestionsError } =
    await serviceClient
      .from("academy_exercises")
      .select(
        "title, instructions, difficulty, expected_concepts, hints, explanation, question_type, choices, correct_answer, attempt_limit",
      )
      .eq("lesson_id", input.lesson_id)
      .eq("published", true)
      .eq("status", "published")
      .is("practice_session_id", null)
      .or(`release_at.is.null,release_at.lte.${new Date().toISOString()}`);
  if (preparedQuestionsError)
    return json({ error: "Could not load this lesson's prepared practice questions." }, 500);

  const eligibleQuestions = deduplicateQuestions(preparedQuestions ?? []).filter((question) => {
    if (
      !["multiple_choice", "true_false", "short_answer"].includes(
        question.question_type,
      ) ||
      !question.correct_answer?.trim()
    )
      return false;
    return (
      question.question_type !== "multiple_choice" ||
      (Array.isArray(question.choices) && question.choices.length >= 2)
    );
  });
  const usedQuestionKeys = new Set<string>();
  for (const questionKey of existingQuestionKeys)
    usedQuestionKeys.add(questionKey);
  let sessionOffset = 0;
  const sessionPageSize = 500;
  while (true) {
    const { data: previousSessions, error: previousSessionsError } =
      await serviceClient
        .from("academy_practice_sessions")
        .select("id")
        .eq("student_id", authResult.user.id)
        .eq("lesson_id", input.lesson_id)
        .neq("id", input.session_id)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .range(sessionOffset, sessionOffset + sessionPageSize - 1);
    if (previousSessionsError)
      return json({ error: "Could not check your previous practice questions." }, 500);

    const sessionIds = (previousSessions ?? []).map((session) => session.id);
    for (let index = 0; index < sessionIds.length; index += 100) {
      const { data: previousQuestions, error: previousQuestionsError } =
        await serviceClient
          .from("academy_exercises")
          .select("title, instructions")
          .in("practice_session_id", sessionIds.slice(index, index + 100));
      if (previousQuestionsError)
        return json({ error: "Could not check your previous practice questions." }, 500);
      for (const question of previousQuestions ?? [])
        usedQuestionKeys.add(questionIdentity(question));
    }

    if (sessionIds.length < sessionPageSize) break;
    sessionOffset += sessionIds.length;
  }

  const unseenQuestions = eligibleQuestions.filter(
    (question) => !usedQuestionKeys.has(questionIdentity(question)),
  );
  const selectedQuestions = selectMixedQuestionSet(
    unseenQuestions,
    MAX_QUESTION_COUNT - existingQuestionCount,
  );
  if (selectedQuestions.length === 0) {
    if (existingQuestionCount > 0) {
      const savedSession = await readSessionQuestions(
        serviceClient,
        input.session_id,
      );
      if (savedSession.error)
        return json({ error: "Could not restore this practice session." }, 500);
      return json({
        session_id: input.session_id,
        questions: savedSession.data,
      });
    }
    return json({
      error:
        eligibleQuestions.length === 0
          ? "No teacher-prepared practice questions are available for this lesson yet. Please ask your teacher to add questions."
          : "You have practised all available questions for this lesson. Ask your teacher for more questions.",
    }, 422);
  }

  const sessionError = await ensurePracticeSession();
  if (sessionError) return sessionError;

  const { error: insertPreparedError } = await serviceClient
    .from("academy_exercises")
    .insert(
      selectedQuestions.map((question, index) => ({
        lesson_id: input.lesson_id,
        title: question.title,
        instructions: question.instructions,
        difficulty: question.difficulty,
        expected_concepts: question.expected_concepts,
        hints: question.hints,
        explanation: question.explanation,
        question_type: question.question_type,
        choices: question.choices,
        correct_answer: question.correct_answer,
        attempt_limit: question.attempt_limit,
        published: true,
        status: "published",
        practice_session_id: input.session_id,
        practice_question_number: existingQuestionCount + index + 1,
      })),
    );
  if (insertPreparedError) {
    const racedQuestions = await readSessionQuestions(serviceClient, input.session_id);
    if (
      !racedQuestions.error &&
      racedQuestions.data.length === existingQuestionCount + selectedQuestions.length
    )
      return json({ session_id: input.session_id, questions: racedQuestions.data });
    console.error("Prepared practice questions could not be saved", insertPreparedError);
    return json({ error: "The prepared questions could not be loaded for this practice session." }, 500);
  }

  const saved = await readSessionQuestions(serviceClient, input.session_id);
  if (saved.error || saved.data.length !== existingQuestionCount + selectedQuestions.length)
    return json({ error: "The prepared practice questions could not be loaded. Please retry." }, 500);
  return json({ session_id: input.session_id, questions: saved.data });
});

async function readSessionQuestions(client: ReturnType<typeof createClient>, sessionId: string) {
  const { data, error } = await client
    .from("academy_exercises")
    .select(
      "id, lesson_id, title, instructions, difficulty, question_type, choices, attempt_limit, practice_question_number, academy_lessons(title, academy_weeks(academy_courses(language)))",
    )
    .eq("practice_session_id", sessionId)
    .order("practice_question_number");
  if (error) return { data: [], error };
  return {
    data: (data ?? []).map((question) => {
      const lesson = Array.isArray(question.academy_lessons)
        ? question.academy_lessons[0]
        : question.academy_lessons;
      const week = Array.isArray(lesson?.academy_weeks)
        ? lesson.academy_weeks[0]
        : lesson?.academy_weeks;
      const course = Array.isArray(week?.academy_courses)
        ? week.academy_courses[0]
        : week?.academy_courses;
      return {
        id: question.id,
        lesson_id: question.lesson_id,
        title: question.title,
        instructions: question.instructions,
        difficulty: question.difficulty,
        question_type: question.question_type,
        choices: question.choices,
        attempt_limit: question.attempt_limit,
        practice_question_number: question.practice_question_number,
        academy_lessons: { title: lesson?.title ?? "Lesson" },
        language: course?.language ?? "python",
      };
    }),
    error: null,
  };
}

function normaliseQuestionText(value: unknown) {
  return String(value ?? "")
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function questionIdentity(question: {
  title?: unknown;
  instructions?: unknown;
}) {
  return `${normaliseQuestionText(question.title)}::${normaliseQuestionText(question.instructions)}`;
}

function normaliseDifficulty(value: unknown): PracticeDifficulty | null {
  switch (String(value ?? "").trim().toLocaleLowerCase()) {
    case "easy":
    case "beginner":
    case "basic":
    case "simple":
      return "easy";
    case "intermediate":
    case "developing":
    case "medium":
    case "moderate":
      return "intermediate";
    case "hard":
    case "challenge":
    case "advanced":
    case "difficult":
      return "hard";
    default:
      return null;
  }
}

function selectMixedQuestionSet<T extends Record<string, unknown>>(
  questions: T[],
  questionCount = MAX_QUESTION_COUNT,
) {
  const candidates = questions.slice();
  for (let index = candidates.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [candidates[index], candidates[swapIndex]] = [
      candidates[swapIndex],
      candidates[index],
    ];
  }

  const selected: T[] = [];
  const selectedIds = new Set<T>();
  for (const difficulty of ["easy", "intermediate", "hard"] as const) {
    if (selected.length >= questionCount) break;
    const candidate = candidates.find(
      (question) =>
        !selectedIds.has(question) &&
        normaliseDifficulty(question.difficulty) === difficulty,
    );
    if (candidate) {
      selected.push(candidate);
      selectedIds.add(candidate);
    }
  }

  for (const question of candidates) {
    if (selected.length >= questionCount) break;
    if (!selectedIds.has(question)) {
      selected.push(question);
      selectedIds.add(question);
    }
  }

  for (let index = selected.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [selected[index], selected[swapIndex]] = [
      selected[swapIndex],
      selected[index],
    ];
  }

  return selected;
}

function deduplicateQuestions<T extends Record<string, unknown>>(questions: T[]) {
  const seenTitles = new Set<string>();
  const seenInstructions = new Set<string>();
  const fingerprints: Set<string>[] = [];
  const unique: T[] = [];

  for (const question of questions) {
    const title = normaliseQuestionText(question.title);
    const instructions = normaliseQuestionText(question.instructions);
    if (!title || !instructions || seenTitles.has(title) || seenInstructions.has(instructions)) {
      continue;
    }

    const tokens = new Set((title + " " + instructions).split(/\s+/).filter(Boolean));
    const nearDuplicate = fingerprints.some((previous) => {
      let intersection = 0;
      for (const token of tokens) if (previous.has(token)) intersection += 1;
      const union = new Set([...tokens, ...previous]).size;
      return union > 0 && intersection / union >= 0.88;
    });
    if (nearDuplicate) continue;

    seenTitles.add(title);
    seenInstructions.add(instructions);
    fingerprints.push(tokens);
    unique.push(question);
  }
  return unique;
}
