// Browser-side client for the same Pyodide worker the graded Python editor uses.
//
// It runs in a Worker (not on the page), reports loading so the terminal can say
// "Starting Python...", and exposes terminate() so the terminal can kill a
// program that never finishes. The terminal itself owns the timeout; this module
// only knows how to start, reset and stop the worker.

let worker = null;
let activeJob = null;

function ensureWorker() {
  if (worker) return worker;
  worker = new Worker(new URL("../workers/pythonWorker.js", import.meta.url));
  worker.onmessage = (event) => {
    const job = activeJob;
    if (!job || event.data?.id !== job.id) return;
    if (event.data.type === "loading") {
      job.onStatus?.("starting");
      return;
    }
    if (event.data.type === "ready") {
      job.onStatus?.("ready");
      return;
    }
    if (event.data.type === "loading-packages") {
      job.onStatus?.("loading-packages", event.data.packages ?? []);
      return;
    }
    if (event.data.type === "result") {
      activeJob = null;
      job.resolve(event.data.output);
      return;
    }
    if (event.data.type === "error") {
      activeJob = null;
      job.reject(new Error(event.data.message));
    }
  };
  worker.onerror = (event) => {
    const job = activeJob;
    activeJob = null;
    terminatePythonTerminalRuntime();
    job?.reject(new Error(event.message || "Python runtime failed."));
  };
  return worker;
}

export function runPythonTerminal(code, { stdin = "", onStatus } = {}) {
  return new Promise((resolve, reject) => {
    try {
      const target = ensureWorker();
      const id = `${Date.now()}-${Math.random()}`;
      activeJob = { id, resolve, reject, onStatus };
      target.postMessage({ type: "run", id, code, stdin, repl: true });
    } catch (error) {
      activeJob = null;
      reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
}

export function resetPythonTerminalRuntime() {
  activeJob = null;
  if (worker) worker.postMessage({ type: "reset" });
}

export function terminatePythonTerminalRuntime() {
  activeJob = null;
  if (worker) {
    worker.terminate();
    worker = null;
  }
}
