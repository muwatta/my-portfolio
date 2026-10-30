import { useEffect, useMemo, useRef, useState } from "react";
import { createTerminal } from "../../lib/academyTerminal";
import { separateTerminalInstructions } from "../../lib/academyTerminalContent";
import {
  resetPythonTerminalRuntime,
  runPythonTerminal,
  terminatePythonTerminalRuntime,
} from "../../lib/pythonTerminalRuntime";
import ProtectedContent from "./ProtectedContent";
import TerminalFrame from "./TerminalFrame";

const BANNER =
  "Type help to see the commands. Try Python with python, or print(\"Hello\").";

export default function TerminalEditor({
  starterScript = "",
  starterFiles,
  commandSuggestions = [],
  expanded = false,
  inputId = "terminal-input",
}) {
  const {
    code: scriptCode,
    instructions,
  } = separateTerminalInstructions(starterScript);
  // The filesystem is seeded from the lesson, so a lesson about grep starts with
  // a file worth grepping rather than an empty prompt.
  const initialFiles = useMemo(() => {
    const files = {};
    for (const line of scriptCode.split("\n")) {
      const match = line.match(/^#\s*(\S+)\s*(.*)$/);
      if (match) files[`/${match[1]}`] = match[2];
    }
    if (Object.keys(files).length === 0) {
      Object.assign(
        files,
        starterFiles ?? { "/notes.txt": "hello\nsecond line\n" },
      );
    }
    return files;
  }, [scriptCode, starterFiles]);

  const [pythonStatus, setPythonStatus] = useState("");
  const [editorState, setEditorState] = useState(null);
  const editorResolveRef = useRef(null);
  const runGeneration = useRef(0);

  // The edit command hands the file to this small editor and waits for Save or
  // Cancel, so file contents can span several lines on a phone keyboard.
  function requestEdit(name, contents) {
    return new Promise((resolve) => {
      editorResolveRef.current?.(null);
      editorResolveRef.current = resolve;
      setEditorState({ name, value: contents });
    });
  }

  const terminal = useMemo(
    () =>
      createTerminal(initialFiles, {
        runPython: (code, { stdin }) =>
          runPythonTerminal(code, {
            stdin,
            onStatus: (status, packages = []) => {
              if (status === "starting") setPythonStatus("Starting Python…");
              else if (status === "loading-packages")
                setPythonStatus(`Downloading ${packages.join(", ")}…`);
              else setPythonStatus("");
            },
          }),
        requestInput: (message) =>
          typeof window !== "undefined" && typeof window.prompt === "function"
            ? window.prompt(message)
            : null,
        editFile: requestEdit,
        onPythonTimeout: terminatePythonTerminalRuntime,
        resetPython: resetPythonTerminalRuntime,
        pythonTimeoutMs: 5000,
      }),
    [initialFiles],
  );

  const [lines, setLines] = useState([]);
  const [input, setInput] = useState("");
  const [commandHistory, setCommandHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [workingDirectory, setWorkingDirectory] = useState("/");
  const [promptState, setPromptState] = useState("$");
  const outputRef = useRef(null);
  const inputRef = useRef(null);

  function refresh() {
    setLines(terminal.transcript());
  }

  useEffect(() => {
    runGeneration.current += 1;
    editorResolveRef.current?.(null);
    editorResolveRef.current = null;
    setEditorState(null);
    terminal.reset(initialFiles);
    setLines([{ kind: "system", text: BANNER }]);
    setCommandHistory([]);
    setHistoryIndex(-1);
    setWorkingDirectory("/");
    setPromptState("$");
    setPythonStatus("");
  }, [terminal, initialFiles]);

  useEffect(
    () => () => {
      editorResolveRef.current?.(null);
      editorResolveRef.current = null;
    },
    [],
  );

  useEffect(() => {
    const output = outputRef.current;
    if (!output) return;
    if (typeof output.scrollTo === "function") {
      output.scrollTo({ top: output.scrollHeight });
    } else {
      output.scrollTop = output.scrollHeight;
    }
  }, [lines, pythonStatus]);

  function submit(event) {
    event.preventDefault();
    const line = input;
    setInput("");
    setHistoryIndex(-1);
    if (line.trim()) {
      setCommandHistory((previous) => [line, ...previous].slice(0, 50));
    }
    const generation = runGeneration.current;
    const pending = terminal.run(line);
    // Shell commands finish before this call returns, so the transcript is
    // already complete. Python resolves later and refreshes when it does.
    refresh();
    setWorkingDirectory(terminal.cwd());
    setPromptState(terminal.prompt());
    if (pending && typeof pending.then === "function") {
      pending
        .catch(() => {})
        .finally(() => {
          if (generation !== runGeneration.current) return;
          refresh();
          setWorkingDirectory(terminal.cwd());
          setPromptState(terminal.prompt());
          setPythonStatus("");
          inputRef.current?.focus();
        });
    } else {
      inputRef.current?.focus();
    }
  }

  function onKeyDown(event) {
    if (event.key === "ArrowUp") {
      event.preventDefault();
      const next = Math.min(historyIndex + 1, commandHistory.length - 1);
      if (next >= 0) {
        setHistoryIndex(next);
        setInput(commandHistory[next]);
      }
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      const next = historyIndex - 1;
      setHistoryIndex(next);
      setInput(next >= 0 ? commandHistory[next] : "");
    }
  }

  function closeEditor(value) {
    const resolve = editorResolveRef.current;
    editorResolveRef.current = null;
    setEditorState(null);
    resolve?.(value);
    inputRef.current?.focus();
  }

  function startOver() {
    runGeneration.current += 1;
    const resolveEditor = editorResolveRef.current;
    editorResolveRef.current = null;
    setEditorState(null);
    resolveEditor?.(null);
    terminatePythonTerminalRuntime();
    terminal.reset(initialFiles);
    setLines([{ kind: "system", text: BANNER }]);
    setCommandHistory([]);
    setHistoryIndex(-1);
    setInput("");
    setWorkingDirectory("/");
    setPromptState("$");
    setPythonStatus("");
    inputRef.current?.focus();
  }

  const promptLabel =
    promptState === "$"
      ? `student@academy:${workingDirectory}$`
      : promptState;
  const promptTitle =
    promptState === "$" ? `student@academy:${workingDirectory}` : promptState;

  return (
    <TerminalFrame title="Command-line practice terminal" variant="shell">
      {instructions.length > 0 && (
        <ProtectedContent className="border-b border-emerald-900/70 bg-emerald-950/40 px-4 py-3 text-sm leading-6 text-emerald-100">
          <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-300">
            Lesson prompt
          </p>
          <ul className="space-y-1">
            {instructions.map((instruction, index) => (
              <li key={`${instruction}-${index}`}>{instruction}</li>
            ))}
          </ul>
        </ProtectedContent>
      )}
      {commandSuggestions.length > 0 && (
        <div className="border-b border-slate-800 bg-slate-900/70 px-3 py-3 sm:px-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs font-semibold text-slate-400">
              Try a command
            </span>
            {commandSuggestions.map((command) => (
              <button
                key={command}
                type="button"
                onClick={() => {
                  setInput(command);
                  inputRef.current?.focus();
                }}
                className="min-h-9 rounded-lg border border-emerald-900 bg-emerald-950/70 px-2.5 font-mono text-xs font-semibold text-emerald-200 transition hover:border-emerald-500 hover:bg-emerald-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                {command}
              </button>
            ))}
          </div>
        </div>
      )}
      <div
        ref={outputRef}
        role="log"
        aria-label="Terminal output"
        aria-live="polite"
        className={`overflow-auto p-4 font-mono text-sm leading-6 ${
          expanded ? "max-h-[28rem] min-h-72 sm:min-h-96" : "max-h-80 min-h-48"
        }`}
      >
        {lines.map((line, index) => (
          <p
            key={index}
            className={`whitespace-pre-wrap ${
              line.kind === "input"
                ? "text-cyan-300"
                : line.kind === "system"
                  ? "text-slate-500"
                  : "text-emerald-200"
            }`}
          >
            {line.kind === "input"
              ? `${line.prompt ?? "$"} ${line.text}`
              : line.text || " "}
          </p>
        ))}
        {pythonStatus && (
          <p className="whitespace-pre-wrap text-slate-400">{pythonStatus}</p>
        )}
      </div>

      {editorState && (
        <div className="border-t border-slate-800 bg-slate-900/70 p-3 sm:p-4">
          <label
            htmlFor="terminal-file-editor"
            className="block text-xs font-semibold uppercase tracking-[0.14em] text-emerald-300"
          >
            Editing {editorState.name}
          </label>
          <textarea
            id="terminal-file-editor"
            autoFocus
            value={editorState.value}
            onChange={(event) =>
              setEditorState((current) =>
                current ? { ...current, value: event.target.value } : current,
              )
            }
            rows={6}
            spellCheck="false"
            autoCapitalize="off"
            autoCorrect="off"
            autoComplete="off"
            aria-label="File contents"
            className="mt-2 w-full resize-y rounded-xl border border-slate-700 bg-slate-950 p-3 font-mono text-sm text-slate-100 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30"
          />
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => closeEditor(editorState.value)}
              className="button-primary min-h-10"
            >
              Save file
            </button>
            <button
              type="button"
              onClick={() => closeEditor(null)}
              className="button-secondary min-h-10 border-slate-700 text-slate-200"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <form
        onSubmit={submit}
        className="flex flex-col gap-3 border-t border-slate-800 px-3 py-3 sm:flex-row sm:items-center sm:px-4"
      >
        <div className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/30 sm:flex-1">
          <label
            htmlFor={inputId}
            className="min-w-0 max-w-[42%] shrink-0 truncate font-mono text-xs font-semibold text-emerald-300 sm:max-w-none"
            title={promptTitle}
          >
            {promptLabel}
          </label>
          <input
            id={inputId}
            ref={inputRef}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={onKeyDown}
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck="false"
            autoComplete="off"
            placeholder={
              promptState === ">>>"
                ? "type Python code"
                : promptState === "..."
                  ? "finish with a blank line"
                  : "try ls or python"
            }
            aria-label="Terminal command"
            className="min-h-12 min-w-0 flex-1 bg-transparent font-mono text-sm text-slate-100 outline-none placeholder:text-slate-500"
          />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <button type="submit" className="button-primary min-h-11 w-full sm:w-auto">
            Run command
          </button>
          <button
            type="button"
            className="button-secondary min-h-11 w-full border-slate-700 text-slate-200 sm:w-auto"
            onClick={startOver}
          >
            Start over
          </button>
        </div>
      </form>
    </TerminalFrame>
  );
}
