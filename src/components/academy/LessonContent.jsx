import { useState } from "react";
import ProtectedContent from "./ProtectedContent";

function CodeBlock({ code }) {
  return (
    <pre className="overflow-x-auto rounded-xl bg-slate-950 p-4 text-sm leading-6 text-slate-100">
      <code>{code}</code>
    </pre>
  );
}

export default function LessonContent({ content = {} }) {
  const [visibleHintCount, setVisibleHintCount] = useState(0);
  const hints = Array.isArray(content.hints) ? content.hints : [];
  const weeklyPlan = Array.isArray(content.weekly_plan) ? content.weekly_plan : [];
  const components = Array.isArray(content.components) ? content.components : [];
  const wiring = Array.isArray(content.wiring) ? content.wiring : [];
  const safety = Array.isArray(content.safety) ? content.safety : [];
  const verification = Array.isArray(content.verification) ? content.verification : [];
  const concepts = Array.isArray(content.concepts) ? content.concepts : [];
  const hasRenderableContent = Boolean(
    content.goal ||
    content.explanation ||
    content.connection ||
    content.project ||
    content.challenge ||
    content.reflection ||
    (Array.isArray(content.paragraphs) && content.paragraphs.length) ||
    (Array.isArray(content.examples) && content.examples.length) ||
    (Array.isArray(content.activities) && content.activities.length) ||
    (Array.isArray(content.skills) && content.skills.length) ||
    weeklyPlan.length ||
    hints.length ||
    components.length ||
    wiring.length ||
    safety.length ||
    verification.length ||
    concepts.length ||
    content.pattern ||
    content.practical_exercise,
  );

  return (
    <ProtectedContent className="space-y-6 text-[15px] leading-7 text-slate-700 dark:text-slate-200">
      {!hasRenderableContent && (
        <div
          role="status"
          className="rounded-xl border border-amber-300 bg-amber-50 p-5 text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100"
        >
          <h2 className="font-bold">Lesson content is being prepared</h2>
          <p className="mt-2">
            This lesson is published, but its learning notes have not loaded
            yet. Please try again shortly or contact your teacher.
          </p>
        </div>
      )}
      {(content.phase || content.module) && (
        <p className="text-sm font-semibold text-indigo-700 dark:text-indigo-300">
          {[content.phase, content.module].filter(Boolean).join(" · ")}
        </p>
      )}
      {content.goal && (
        <section className="rounded-xl border border-cyan-200 bg-cyan-50 p-5 dark:border-cyan-900 dark:bg-cyan-950/30">
          <h2 className="font-bold text-slate-900 dark:text-white">
            Lesson goal
          </h2>
          <p className="mt-2">{content.goal}</p>
        </section>
      )}
      {weeklyPlan.length > 0 && (
        <section className="rounded-xl border border-indigo-200 bg-indigo-50 p-5 dark:border-indigo-900 dark:bg-indigo-950/30">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Your weekly plan
          </h2>
          <ol className="mt-4 space-y-3">
            {weeklyPlan.map((activity, index) => (
              <li
                key={`${activity.label}-${index}`}
                className="grid gap-1 border-l-2 border-indigo-300 pl-3 sm:grid-cols-[9rem_1fr] sm:gap-3"
              >
                <span className="font-semibold text-slate-900 dark:text-white">
                  {activity.label}
                </span>
                <span>{activity.activity}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
      {content.explanation && <p>{content.explanation}</p>}
      {Array.isArray(content.paragraphs) &&
        content.paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      {content.pattern && (
        <p className="rounded-lg bg-slate-100 px-4 py-3 font-semibold text-slate-900 dark:bg-slate-800 dark:text-white">
          Key pattern: {content.pattern}
        </p>
      )}
      {concepts.length > 0 && (
        <section className="rounded-xl border border-slate-200 p-5 dark:border-slate-800">
          <h2 className="font-bold text-slate-900 dark:text-white">
            Key concepts
          </h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {concepts.map((concept) => (
              <li key={concept}>{concept}</li>
            ))}
          </ul>
        </section>
      )}
      {Array.isArray(content.examples) &&
        content.examples.map((example) => (
          <CodeBlock key={example} code={example} />
        ))}
      {Array.isArray(content.activities) && content.activities.length > 0 && (
        <section className="rounded-xl border border-cyan-200 bg-cyan-50 p-5 dark:border-cyan-900 dark:bg-cyan-950/30">
          <h2 className="font-bold text-slate-900 dark:text-white">Try this</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {content.activities.map((activity) => (
              <li key={activity}>{activity}</li>
            ))}
          </ul>
        </section>
      )}
      {content.connection && (
        <section>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Why this matters for AI/ML
          </h2>
          <p className="mt-2">{content.connection}</p>
        </section>
      )}
      {content.skills?.length > 0 && (
        <section className="rounded-xl border border-slate-200 p-5 dark:border-slate-800">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Skills to practise
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {content.skills.map((skill) => (
              <span
                key={skill}
                className="rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700 dark:bg-blue-950/40 dark:text-blue-200"
              >
                {skill}
              </span>
            ))}
          </div>
        </section>
      )}
      {content.project && (
        <section className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 dark:border-emerald-900 dark:bg-emerald-950/30">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Build challenge
          </h2>
          <p className="mt-2">{content.project}</p>
        </section>
      )}
      {content.practical_exercise && (
        <section className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 dark:border-emerald-900 dark:bg-emerald-950/30">
          <h2 className="font-bold text-slate-900 dark:text-white">
            Practical build
          </h2>
          <p className="mt-2">{content.practical_exercise}</p>
        </section>
      )}
      {components.length > 0 && (
        <section className="rounded-xl border border-slate-200 p-5 dark:border-slate-800">
          <h2 className="font-bold text-slate-900 dark:text-white">
            Component checklist
          </h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {components.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      )}
      {wiring.length > 0 && (
        <section className="rounded-xl border border-cyan-200 bg-cyan-50 p-5 dark:border-cyan-900 dark:bg-cyan-950/30">
          <h2 className="font-bold text-slate-900 dark:text-white">
            Wiring and setup
          </h2>
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            {wiring.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ol>
        </section>
      )}
      {safety.length > 0 && (
        <section className="rounded-xl border border-amber-300 bg-amber-50 p-5 text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100">
          <h2 className="font-bold">Safety first</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {safety.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      )}
      {verification.length > 0 && (
        <section className="rounded-xl border border-violet-200 bg-violet-50 p-5 dark:border-violet-900 dark:bg-violet-950/30">
          <h2 className="font-bold text-slate-900 dark:text-white">
            Practical verification
          </h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {verification.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </section>
      )}
      {hints.length > 0 && (
        <section className="rounded-xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-900 dark:bg-amber-950/30">
          <h2 className="font-bold text-slate-900 dark:text-white">
            Need a hint?
          </h2>
          {visibleHintCount > 0 && (
            <ol className="mt-3 list-decimal space-y-2 pl-5">
              {hints.slice(0, visibleHintCount).map((hint) => (
                <li key={hint}>{hint}</li>
              ))}
            </ol>
          )}
          <button
            type="button"
            className="button-secondary mt-4"
            onClick={() =>
              setVisibleHintCount((count) => Math.min(count + 1, hints.length))
            }
            disabled={visibleHintCount >= hints.length}
          >
            {visibleHintCount >= hints.length
              ? "All hints shown"
              : visibleHintCount === 0
                ? "Show first hint"
                : "Show next hint"}
          </button>
        </section>
      )}
      {content.challenge && (
        <section className="rounded-xl border border-violet-200 bg-violet-50 p-5 dark:border-violet-900 dark:bg-violet-950/30">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Challenge
          </h2>
          <p className="mt-2">{content.challenge}</p>
        </section>
      )}
      {content.reflection && (
        <section className="rounded-xl border border-slate-200 p-5 dark:border-slate-800">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Reflect
          </h2>
          <p className="mt-2">{content.reflection}</p>
        </section>
      )}
    </ProtectedContent>
  );
}
