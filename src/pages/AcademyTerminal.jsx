import { useState } from "react";
import {
  FiChevronRight,
  FiCommand,
  FiFolder,
  FiInfo,
  FiTerminal,
} from "react-icons/fi";
import TerminalEditor from "../components/academy/TerminalEditor";
import {
  TERMINAL_CODE_SUGGESTIONS,
  TERMINAL_STARTER_FILES,
} from "../lib/terminalSamples";

const PRACTICE_TOPICS = [
  {
    id: "navigation",
    title: "Find your way around",
    level: "Start here",
    description: "Check where you are, look around, and move between folders.",
    steps: [
      "Check your current location.",
      "List the files and folders here.",
      "Open the projects folder and list its contents.",
    ],
    commands: ["pwd", "ls", "cd projects", "ls"],
  },
  {
    id: "read-files",
    title: "Read and inspect files",
    level: "Build confidence",
    description: "Open a file and learn what its contents tell you.",
    steps: [
      "Read notes.txt.",
      "Read the project readme.",
      "Preview just the first two lines of todo.txt.",
    ],
    commands: ["cat notes.txt", "cat projects/readme.txt", "head -n 2 projects/todo.txt"],
  },
  {
    id: "search",
    title: "Search and summarize",
    level: "Find useful details",
    description: "Search text and count what a file contains.",
    steps: [
      "Find the line about practice in notes.txt.",
      "Look for the word sensors in the project files.",
      "Count lines, words, and characters in todo.txt.",
    ],
    commands: [
      "grep practice notes.txt",
      "grep sensors projects/readme.txt",
      "wc projects/todo.txt",
    ],
  },
  {
    id: "make-files",
    title: "Create and organize",
    level: "Try it yourself",
    description: "Create a folder and file, then check that they are there.",
    steps: [
      "Create a folder called practice.",
      "Move into it and make a file called ideas.txt.",
      "List the folder, then return to the starting folder.",
    ],
    commands: ["mkdir practice", "cd practice", "touch ideas.txt", "ls", "cd .."],
  },
];

const COMMAND_REFERENCE = [
  ["pwd", "Show your current folder"],
  ["ls", "List files and folders"],
  ["cd projects", "Move into a folder"],
  ["cd ..", "Go up one folder"],
  ["cat notes.txt", "Read a file"],
  ["python", "Start a Python REPL"],
  ['print("Hello")', "Run one line of Python"],
  ["python app.py", "Run a Python file"],
  ["help", "See every available command"],
];

export default function AcademyTerminal() {
  const [activeTopicId, setActiveTopicId] = useState(PRACTICE_TOPICS[0].id);
  const activeTopic =
    PRACTICE_TOPICS.find((topic) => topic.id === activeTopicId) ??
    PRACTICE_TOPICS[0];

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 px-3 py-4 sm:space-y-7 sm:px-6 sm:py-7 lg:px-8">
      <header className="always-dark relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-emerald-950 to-teal-950 p-5 text-white shadow-xl sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-20 -z-10 h-64 w-64 rounded-full border-[28px] border-emerald-200/10 sm:h-80 sm:w-80"
        />
        <div className="relative">
          <p className="inline-flex items-center gap-2 rounded-full border border-emerald-100/15 bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-emerald-100">
            <FiTerminal aria-hidden="true" />
            Standalone practice
          </p>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Command-line practice
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-emerald-50/90 sm:text-base">
            Learn by trying real commands in a safe, pretend terminal. Choose a
            short task, tap a suggested command, and see what happens. You can
            also run Python right here with python, print("Hello"), or
            python app.py.
          </p>
          <div className="mt-5 flex items-start gap-2 rounded-xl border border-white/10 bg-white/5 p-3 text-xs leading-5 text-emerald-50/80 sm:max-w-2xl sm:text-sm">
            <FiInfo aria-hidden="true" className="mt-0.5 shrink-0 text-emerald-200" />
            <p>
              This is a sandbox for independent practice. It cannot access your
              device and does not change lesson progress or award points.
            </p>
          </div>
        </div>
      </header>

      <section aria-labelledby="practice-topics-heading" className="space-y-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-emerald-800 dark:text-emerald-300">
            Pick a practice path
          </p>
          <h2 id="practice-topics-heading" className="mt-1 text-xl font-extrabold tracking-tight">
            What would you like to try?
          </h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {PRACTICE_TOPICS.map((topic) => {
            const selected = topic.id === activeTopicId;
            return (
              <button
                key={topic.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setActiveTopicId(topic.id)}
                className={`min-w-0 rounded-2xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                  selected
                    ? "border-emerald-500 bg-emerald-50 shadow-sm ring-1 ring-emerald-500 dark:bg-emerald-950/40"
                    : "border-slate-200 bg-white hover:border-emerald-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-800"
                }`}
              >
                <span className="flex items-start justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block text-xs font-bold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
                      {topic.level}
                    </span>
                    <span className="mt-1 block font-bold text-slate-950 dark:text-white">
                      {topic.title}
                    </span>
                  </span>
                  <FiChevronRight
                    aria-hidden="true"
                    className={`mt-1 shrink-0 text-lg transition ${
                      selected ? "text-emerald-700 dark:text-emerald-300" : "text-slate-400"
                    }`}
                  />
                </span>
                <span className="mt-2 block text-sm leading-5 text-slate-600 dark:text-slate-300">
                  {topic.description}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section
        aria-labelledby="active-task-heading"
        className="grid gap-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(14rem,0.75fr)] dark:border-slate-800 dark:bg-slate-900"
      >
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-emerald-800 dark:text-emerald-300">
            Your practice task
          </p>
          <h2 id="active-task-heading" className="mt-1 text-xl font-extrabold">
            {activeTopic.title}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            {activeTopic.description}
          </p>
          <ol className="mt-4 space-y-2">
            {activeTopic.steps.map((step, index) => (
              <li key={step} className="flex items-start gap-3 text-sm leading-5">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
                  {index + 1}
                </span>
                <span className="pt-0.5 text-slate-700 dark:text-slate-200">
                  {step}
                </span>
              </li>
            ))}
          </ol>
        </div>
        <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-950/60">
          <p className="flex items-center gap-2 text-sm font-bold">
            <FiFolder aria-hidden="true" className="text-emerald-700 dark:text-emerald-300" />
            Files in your sandbox
          </p>
          <ul className="mt-3 space-y-2 font-mono text-xs text-slate-600 dark:text-slate-300">
            <li className="flex items-center gap-2">
              <FiFolder aria-hidden="true" className="text-amber-600" />
              projects/
            </li>
            <li className="pl-5">readme.txt</li>
            <li className="pl-5">todo.txt</li>
            <li className="flex items-center gap-2">
              <FiCommand aria-hidden="true" className="text-slate-400" />
              notes.txt
            </li>
          </ul>
          <p className="mt-3 border-t border-slate-200 pt-3 text-xs leading-5 text-slate-500 dark:border-slate-800 dark:text-slate-400">
            Tap a green command below the terminal prompt to fill it in. Press
            Run command when you are ready.
          </p>
        </div>
      </section>

      <TerminalEditor
        starterFiles={TERMINAL_STARTER_FILES}
        commandSuggestions={[
          ...activeTopic.commands,
          ...TERMINAL_CODE_SUGGESTIONS,
        ]}
        expanded
      />

      <details className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-sm open:pb-5 dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-3 font-bold marker:hidden">
          <span>Quick command reference</span>
          <span className="text-xs font-medium text-emerald-800 group-open:hidden dark:text-emerald-300">
            Show
          </span>
          <span className="hidden text-xs font-medium text-emerald-800 group-open:inline dark:text-emerald-300">
            Hide
          </span>
        </summary>
        <dl className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {COMMAND_REFERENCE.map(([command, description]) => (
            <div
              key={command}
              className="flex min-w-0 items-center gap-3 rounded-xl bg-slate-50 px-3 py-2.5 dark:bg-slate-950/60"
            >
              <dt className="shrink-0 rounded-md bg-white px-2 py-1 font-mono text-xs font-semibold text-emerald-900 shadow-sm dark:bg-slate-800 dark:text-emerald-200">
                {command}
              </dt>
              <dd className="text-xs leading-5 text-slate-600 dark:text-slate-300">
                {description}
              </dd>
            </div>
          ))}
        </dl>
      </details>
    </div>
  );
}
