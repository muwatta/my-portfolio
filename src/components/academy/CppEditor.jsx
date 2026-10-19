import { useEffect, useRef, useState } from "react";
import ProtectedContent from "./ProtectedContent";
import TerminalFrame from "./TerminalFrame";
import { separateTerminalInstructions } from "../../lib/academyTerminalContent";

const MAX_SOURCE_LENGTH = 100000;
const EXECUTION_TIMEOUT = 5000;
let sharedWorker;
let activeJob;
let jobQueue = [];

function rejectJobs(message) {
  const worker = sharedWorker;
  const currentJob = activeJob;
  const queuedJobs = jobQueue;
  sharedWorker = null;
  activeJob = null;
  jobQueue = [];
  worker?.terminate();
  if (currentJob) {
    window.clearTimeout(currentJob.timeout);
    currentJob.reject(new Error(message));
  }
  queuedJobs.forEach((job) => job.reject(new Error(message)));
}

function dispatchJob() {
  if (!sharedWorker || activeJob || !jobQueue.length) return;
  activeJob = jobQueue.shift();
  activeJob.timeout = window.setTimeout(
    () => rejectJobs("Execution stopped. Check the loop condition or reduce the program size."),
    EXECUTION_TIMEOUT,
  );
  sharedWorker.postMessage({
      type: "run",
      id: activeJob.id,
      code: activeJob.code,
      stdin: activeJob.stdin,
    });
}

function getWorker() {
  if (sharedWorker) return sharedWorker;
  sharedWorker = new Worker(new URL("../../workers/cppWorker.js", import.meta.url));
  sharedWorker.onmessage = (event) => {
    const job = activeJob;
    if (!job || event.data?.id !== job.id) return;
    window.clearTimeout(job.timeout);
    activeJob = null;
    if (event.data.type === "result") job.resolve(event.data.output);
    if (event.data.type === "error") job.reject(new Error(event.data.message));
    dispatchJob();
  };
  sharedWorker.onerror = (event) => rejectJobs(event.message || "C++ lab failed.");
  return sharedWorker;
}

function runCpp(code, stdin = "") {
  if (code.length > MAX_SOURCE_LENGTH) {
    return Promise.reject(new Error("This program is too large for the beginner console lab."));
  }
  return new Promise((resolve, reject) => {
    jobQueue.push({ id: `${Date.now()}-${Math.random()}`, code, stdin, resolve, reject });
    try {
      getWorker();
      dispatchJob();
    } catch (error) {
      rejectJobs(error.message || "C++ lab could not start.");
    }
  });
}

export default function CppEditor({
  starterCode = "",
  onSubmit,
  stdin: starterInput = "",
  inputPlaceholder = "Enter values read by cin, separated by spaces or new lines",
  code: controlledCode,
  onCodeChange,
}) {
  const [localCode, setLocalCode] = useState(
    () => separateTerminalInstructions(starterCode).code,
  );
  const code = controlledCode ?? localCode;
  const [programInput, setProgramInput] = useState(starterInput);
  const readsStandardInput = /\b(?:std::)?cin\s*>>/.test(code);
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");
  const [running, setRunning] = useState(false);
  const runId = useRef(0);
  const { code: editableStarterCode, instructions } =
    separateTerminalInstructions(starterCode);

  useEffect(() => {
    runId.current += 1;
    setLocalCode(editableStarterCode);
    setOutput("");
    setError("");
  }, [editableStarterCode]);

  useEffect(() => {
    setProgramInput(starterInput);
  }, [starterInput]);

  useEffect(() => () => {
    runId.current += 1;
  }, []);

  async function run() {
    if (running) return;
    const currentRun = ++runId.current;
    setRunning(true);
    setOutput("");
    setError("");
    try {
      const result = await runCpp(code, programInput);
      if (currentRun === runId.current) setOutput(result);
    } catch (runError) {
      if (currentRun === runId.current) setError(runError.message);
    } finally {
      if (currentRun === runId.current) setRunning(false);
    }
  }

  return (
    <TerminalFrame title="C++ Practice Terminal" variant="cpp" meta="Embedded lab">
      {instructions.length > 0 && (
        <ProtectedContent className="border-b border-cyan-900/70 bg-cyan-950/40 px-4 py-3 text-sm leading-6 text-cyan-100">
          <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.16em] text-cyan-300">
            Lesson prompt
          </p>
          <ul className="space-y-1">
            {instructions.map((instruction, index) => (
              <li key={`${instruction}-${index}`}>{instruction}</li>
            ))}
          </ul>
        </ProtectedContent>
      )}
      <textarea
        aria-label="C++ code editor"
        value={code}
        onChange={(event) => {
          if (controlledCode === undefined) setLocalCode(event.target.value);
          onCodeChange?.(event.target.value);
        }}
        spellCheck="false"
        className="min-h-64 w-full resize-y bg-slate-950 p-4 font-mono text-sm leading-6 text-slate-100 outline-none"
      />
      {readsStandardInput && (
        <label className="block space-y-2 border-t border-slate-800 px-4 py-3 text-sm text-slate-300">
          <span className="font-semibold">Program input</span>
          <textarea
            aria-label="Program input"
            value={programInput}
            onChange={(event) => setProgramInput(event.target.value)}
            placeholder={inputPlaceholder}
            rows={2}
            spellCheck="false"
            className="w-full resize-y rounded-lg border border-slate-700 bg-slate-900 p-3 font-mono text-sm text-slate-100 outline-none focus:border-cyan-500"
          />
          {starterInput.trim() && (
            <span className="block text-xs text-cyan-200">
              Example input is already filled in. Change it to try another
              value.
            </span>
          )}
          <span className="block text-xs text-slate-400">
            Used by statements such as <code>cin &gt;&gt; distance;</code>.
          </span>
          <span className="block text-xs text-slate-400">
            This value is sent when you run the program. It only appears in the
            output if your code prints a result with <code>cout</code>.
          </span>
        </label>
      )}
      <div className="flex flex-wrap gap-2 border-t border-slate-800 p-3">
        <button type="button" className="button-primary" onClick={run} disabled={running}>
          {running ? "Running..." : "Run program"}
        </button>
        <button
          type="button"
          className="button-secondary border-slate-700 text-slate-200"
          onClick={() => {
            runId.current += 1;
            setLocalCode(editableStarterCode);
            setProgramInput(starterInput);
            onCodeChange?.(editableStarterCode);
            setOutput("");
            setError("");
          }}
        >
          Reset
        </button>
        {onSubmit && (
          // Mirrors PythonEditor: onSubmit hands the current source back to the
          // page, which owns the actual assignment submission. Gated on the prop
          // so the in-lesson terminal, which is run-only, gains no dead button.
          <button
            type="button"
            className="button-secondary border-slate-700 text-slate-200"
            onClick={() => onSubmit(code)}
            disabled={running}
          >
            Submit code
          </button>
        )}
      </div>
      {(output || error) && (
        <pre
          role={error ? "alert" : "status"}
          className={`max-h-96 overflow-auto whitespace-pre-wrap border-t border-slate-800 p-4 text-sm ${error ? "text-red-300" : "text-emerald-300"}`}
        >
          {error || output}
        </pre>
      )}
    </TerminalFrame>
  );
}
