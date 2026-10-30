import { FiCode, FiInfo } from "react-icons/fi";
import { Link } from "react-router-dom";
import CppEditor from "../components/academy/CppEditor";

const CPP_STARTER = '#include <iostream>\nint main() {\n    std::cout << "Hello from C++!" << std::endl;\n    return 0;\n}';

export default function AcademyCppTerminal() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-5 px-3 py-4 sm:px-6 sm:py-7">
      <header className="always-dark relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 p-5 text-white shadow-xl sm:p-8">
        <div className="relative">
          <p className="inline-flex items-center gap-2 rounded-full border border-cyan-100/15 bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-cyan-100">
            <FiCode aria-hidden="true" />
            Standalone practice
          </p>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
            C++ practice terminal
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-cyan-50/90 sm:text-base">
            Write C++ directly in the editor and press Run C++. You do not need to create a file or a folder first.
          </p>
          <div className="mt-5 flex items-start gap-2 rounded-xl border border-white/10 bg-white/5 p-3 text-xs leading-5 text-cyan-50/80 sm:text-sm">
            <FiInfo aria-hidden="true" className="mt-0.5 shrink-0 text-cyan-200" />
            <p>
              This sandbox runs in your browser and cannot touch your device. It
              does not change lesson progress or award points.
            </p>
          </div>
        </div>
      </header>

      <CppEditor starterCode={CPP_STARTER} />

      <nav
        aria-label="C++ practice terminal movement"
        className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800"
      >
        <Link
          to="/academy/practice"
          className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          Back
        </Link>
        <Link
          to="/academy/lessons"
          className="inline-flex min-h-11 items-center justify-center rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-cyan-600"
        >
          Next
        </Link>
      </nav>
    </div>
  );
}
