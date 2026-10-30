import { useEffect } from "react";
import { FiCode, FiTerminal, FiX } from "react-icons/fi";
import CppEditor from "./CppEditor";
import TerminalEditor from "./TerminalEditor";
import {
  CPP_STARTER,
  TERMINAL_CODE_SUGGESTIONS,
  TERMINAL_STARTER_FILES,
} from "../../lib/terminalSamples";

const TABS = [
  { id: "shell", label: "Command line", icon: FiTerminal },
  { id: "cpp", label: "C++", icon: FiCode },
];

export default function AcademyTerminalDock({
  open,
  mode = "shell",
  onSelect,
  onClose,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const active = mode === "cpp" ? "cpp" : "shell";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-end bg-slate-950/50 sm:items-stretch">
      <button
        type="button"
        aria-label="Close terminal panel"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Academy terminal"
        className="relative flex h-[85vh] w-full flex-col overflow-hidden rounded-t-2xl bg-slate-950 shadow-2xl sm:h-full sm:max-w-xl sm:rounded-none sm:border-l sm:border-slate-800"
      >
        <header className="flex items-center justify-between gap-3 border-b border-slate-800 bg-slate-900 px-3 py-2">
          <div role="tablist" aria-label="Terminal labs" className="flex gap-1">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const selected = tab.id === active;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => onSelect?.(tab.id)}
                  className={`flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold transition ${
                    selected
                      ? "bg-emerald-500 text-slate-950"
                      : "text-slate-300 hover:bg-slate-800"
                  }`}
                >
                  <Icon aria-hidden="true" />
                  {tab.label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close terminal"
            className="grid h-10 w-10 place-items-center rounded-lg text-slate-300 hover:bg-slate-800"
          >
            <FiX aria-hidden="true" />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {active === "shell" ? (
            <TerminalEditor
              starterFiles={TERMINAL_STARTER_FILES}
              commandSuggestions={TERMINAL_CODE_SUGGESTIONS}
              inputId="terminal-dock-input"
              expanded
            />
          ) : (
            <CppEditor starterCode={CPP_STARTER} />
          )}
        </div>
      </section>
    </div>
  );
}
