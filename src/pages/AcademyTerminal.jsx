import TerminalEditor from "../components/academy/TerminalEditor";

const PRACTICE_TOPICS = [
  {
    title: "Navigate folders",
    task: "Check your current location, list its files, then move into a folder.",
    commands: "pwd · ls · cd",
  },
  {
    title: "Read and inspect files",
    task: "Open notes.txt, find a word in it, and count its lines or words.",
    commands: "cat · grep · wc · head",
  },
  {
    title: "Manage files",
    task: "Create a folder and an empty file, then list the folder contents.",
    commands: "mkdir · touch · ls",
  },
];

export default function AcademyTerminal() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <header className="space-y-2">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-300">
          Standalone practice
        </p>
        <h1 className="text-3xl font-black tracking-tight text-slate-950 dark:text-white">
          Command-line terminal
        </h1>
        <p className="max-w-3xl text-sm leading-6 text-slate-600 dark:text-slate-300">
          Explore command-line topics at your own pace. Try a task below, or
          type <code className="font-mono">help</code> in the terminal to see
          the available commands.
        </p>
      </header>

      <section
        aria-label="Command-line practice topics"
        className="grid gap-3 md:grid-cols-3"
      >
        {PRACTICE_TOPICS.map(({ title, task, commands }) => (
          <article
            key={title}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <h2 className="font-bold text-slate-900 dark:text-white">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
              {task}
            </p>
            <p className="mt-3 font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              {commands}
            </p>
          </article>
        ))}
      </section>

      <TerminalEditor />
    </div>
  );
}
