import { FiCode, FiInfo } from "react-icons/fi";
import PythonEditor from "../components/academy/PythonEditor";

const PYTHON_STARTER = 'print("Hello from Python!")';

export default function AcademyPythonTerminal() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-5 px-3 py-4 sm:px-6 sm:py-7">
      <header className="always-dark relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-violet-950 to-slate-950 p-5 text-white shadow-xl sm:p-8">
        <div className="relative">
          <p className="inline-flex items-center gap-2 rounded-full border border-violet-100/15 bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-violet-100">
            <FiCode aria-hidden="true" />
            Standalone practice
          </p>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Python practice terminal
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-violet-50/90 sm:text-base">
            Write Python directly in the editor and press Run Python. You do not
            need to create a file or a folder first.
          </p>
          <div className="mt-5 flex items-start gap-2 rounded-xl border border-white/10 bg-white/5 p-3 text-xs leading-5 text-violet-50/80 sm:text-sm">
            <FiInfo aria-hidden="true" className="mt-0.5 shrink-0 text-violet-200" />
            <p>
              This sandbox runs in your browser and cannot touch your device. It
              does not change lesson progress or award points.
            </p>
          </div>
        </div>
      </header>

      <PythonEditor starterCode={PYTHON_STARTER} />
    </div>
  );
}
