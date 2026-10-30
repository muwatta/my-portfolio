// A small, safe terminal that runs entirely in the page.
//
// Nothing here touches a real filesystem, a real process or the network. The
// filesystem is a plain object held in memory, and only the commands in COMMANDS
// exist, so a lesson cannot do anything a real shell could do to a student's
// machine. That is the whole point: a student gets to practise a real prompt and
// real commands without a server, and a sandbox escape is not a thing this file
// can express.
//
// Python is the one exception to "only these commands exist". It is still safe:
// the caller injects a runner (the same Pyodide worker the graded Python editor
// uses) and the terminal only decides what to send it. Keeping the runner
// injected is also what makes the Python behaviour testable without a browser.

const MAX_HISTORY = 60;
const MAX_OUTPUT = 20000;
const MAX_LIST = 400;
const DEFAULT_PYTHON_TIMEOUT = 5000;
const MAX_BLOCK_LINES = 200;

const PYTHON_KEYWORD =
  /^(?:def|class|if|elif|else|for|while|try|except|finally|with|import|from|return|pass|break|continue|raise|assert|global|nonlocal|del|yield|async|await|lambda|True|False|None)\b/;
const PYTHON_CALL =
  /(?:^|\s)(?:print|input|len|range|str|int|float|list|dict|set|tuple|sum|max|min|abs|round|sorted|open|type|isinstance|enumerate|zip|map|filter|exit|quit)\s*\(/;
const PYTHON_ASSIGN =
  /^[A-Za-z_][\w.]*\s*(?:=|\+=|-=|\*=|\/=|%=|\/\/=|\*\*=)/;
const PYTHON_GENERIC_CALL = /^[A-Za-z_][\w.]*\s*\(.*\)\s*$/;
const PYTHON_EXPRESSION = /^[\d'"([{]/;

export function normalizePythonQuotes(source) {
  return String(source ?? "")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"');
}

export function looksLikePython(source) {
  const line = String(source ?? "").trim();
  if (!line) return false;
  return (
    PYTHON_KEYWORD.test(line) ||
    PYTHON_CALL.test(line) ||
    PYTHON_GENERIC_CALL.test(line) ||
    PYTHON_ASSIGN.test(line) ||
    (PYTHON_EXPRESSION.test(line) &&
      (/[+\-*/%<>=()[\]{}]/.test(line) ||
        /^['"]/.test(line) ||
        /^\d/.test(line)))
  );
}

function splitArgs(line) {
  // Deliberately simple quoting: enough for `grep "two words" file`, which is
  // all a lesson needs, and it does not try to be a shell.
  const args = [];
  let current = "";
  let quote = null;
  for (const character of line) {
    if (quote) {
      if (character === quote) quote = null;
      else current += character;
      continue;
    }
    if (character === '"' || character === "'") {
      quote = character;
      continue;
    }
    if (/\s/.test(character)) {
      if (current) args.push(current);
      current = "";
      continue;
    }
    current += character;
  }
  if (current) args.push(current);
  return args;
}

function normalise(path, cwd) {
  const parts = (path.startsWith("/") ? path : `${cwd}/${path}`).split("/");
  const out = [];
  for (const part of parts) {
    if (!part || part === ".") continue;
    if (part === "..") out.pop();
    else out.push(part);
  }
  return `/${out.join("/")}`.replace(/\/+$/, "") || "/";
}

function parentOf(path) {
  if (path === "/") return null;
  const cut = path.lastIndexOf("/");
  return cut <= 0 ? "/" : path.slice(0, cut);
}

function baseName(path) {
  return path === "/" ? "/" : path.slice(path.lastIndexOf("/") + 1);
}

export function createTerminal(initialFiles = {}, options = {}) {
  const {
    runPython,
    requestInput,
    editFile,
    onPythonTimeout,
    resetPython,
    pythonTimeoutMs = DEFAULT_PYTHON_TIMEOUT,
  } = options;

  // Two structures rather than one. `files` holds the contents of each file, and
  // `dirs` holds the directories. The first version stored a directory's child
  // names inside the directory's own key, which meant a new file was invisible
  // to ls because nothing kept the parent's list up to date, and the root was
  // not in the map at all so `ls` and `cd .` both failed.
  const files = {};
  const dirs = new Set(["/"]);
  let cwd = "/";
  const history = [];
  const transcript = [];

  // `shell` shows `$`. `python` is the >>> REPL and `block` is the ... prompt
  // used while a def/for/if keeps going.
  let mode = "shell";
  let blockLines = [];
  let blockOrigin = "shell";
  // Bumped by reset() so a slow Python run or an open editor cannot write into
  // the fresh transcript after the student starts over.
  let generation = 0;

  const seed = (next) => {
    for (const [path, contents] of Object.entries(next ?? {})) {
      const full = normalise(path, "/");
      if (full === "/") continue;
      files[full] = String(contents);
      // Every ancestor of a file is a directory.
      let parent = parentOf(full);
      while (parent) {
        dirs.add(parent);
        parent = parentOf(parent);
      }
    }
  };

  function write(text) {
    transcript.push({ kind: "output", text: String(text) });
  }

  function remember(line) {
    history.push(line);
    if (history.length > MAX_HISTORY) history.shift();
  }

  function recordInput(text, promptMark) {
    transcript.push({ kind: "input", text: String(text), prompt: promptMark });
  }

  const isDir = (path) => dirs.has(path);
  const isFile = (path) => Object.prototype.hasOwnProperty.call(files, path);

  // Lists the immediate children of a directory, derived from the keys rather
  // than kept in step by hand, so a file can never be invisible to ls.
  function childrenOf(path) {
    const prefix = path === "/" ? "/" : `${path}/`;
    const seen = new Set();
    for (const candidate of [...dirs, ...Object.keys(files)]) {
      if (candidate === path || !candidate.startsWith(prefix)) continue;
      const rest = candidate.slice(prefix.length);
      if (!rest) continue;
      seen.add(rest.split("/")[0]);
    }
    return [...seen].sort();
  }

  function resolve(name) {
    return normalise(name, cwd);
  }

  const COMMANDS = {
    help: {
      summary: "list the commands this terminal understands",
      run() {
        const names = Object.keys(COMMANDS).sort();
        write("Available commands:");
        for (const name of names) write(`  ${name.padEnd(10)} ${COMMANDS[name].summary}`);
        write("");
        write('Arguments: use quotes for anything with a space, like grep "two words" notes.txt');
      },
    },
    python: {
      summary: "start Python, or run python app.py",
      run() {},
    },
    pwd: {
      summary: "print the current directory",
      run() {
        write(cwd);
      },
    },
    ls: {
      summary: "list what is in a directory",
      run(args) {
        const target = resolve(args[0] ?? ".");
        if (!isDir(target)) {
          write(`ls: ${args[0] ?? "."}: no such directory`);
          return;
        }
        const names = childrenOf(target);
        if (names.length === 0) {
          write("(empty)");
          return;
        }
        for (const name of names.slice(0, MAX_LIST)) {
          const full = target === "/" ? `/${name}` : `${target}/${name}`;
          write(isDir(full) ? `${name}/` : name);
        }
        if (names.length > MAX_LIST) write(`... and ${names.length - MAX_LIST} more`);
      },
    },
    cd: {
      summary: "change directory",
      run(args) {
        const target = resolve(args[0] ?? "/");
        if (!isDir(target)) {
          write(`cd: ${args[0]}: no such directory`);
          return;
        }
        cwd = target;
      },
    },
    cat: {
      summary: "print a file",
      run(args) {
        if (!args.length) {
          write("cat: tell me which file, like cat notes.txt");
          return;
        }
        for (const name of args) {
          const full = resolve(name);
          if (isFile(full)) write(files[full].replace(/\n$/, ""));
          else write(`cat: ${name}: no such file`);
        }
      },
    },
    mkdir: {
      summary: "make a directory",
      run(args) {
        for (const name of args) {
          const full = resolve(name);
          if (isDir(full) || isFile(full)) {
            write(`mkdir: ${name}: already exists`);
            continue;
          }
          dirs.add(full);
        }
      },
    },
    touch: {
      summary: "make an empty file",
      run(args) {
        for (const name of args) {
          const full = resolve(name);
          if (isDir(full)) {
            write(`touch: ${name}: is a directory`);
            continue;
          }
          if (!isFile(full)) files[full] = "";
        }
      },
    },
    edit: {
      summary: "edit a file, then run it with python",
      async run(args) {
        const name = args[0];
        if (!name) {
          write("edit: tell me which file, like edit app.py");
          return;
        }
        const full = resolve(name);
        if (isDir(full)) {
          write(`edit: ${name}: is a directory`);
          return;
        }
        if (typeof editFile !== "function") {
          write("edit: this terminal cannot open an editor.");
          return;
        }
        const expectedGeneration = generation;
        const next = await editFile(name, isFile(full) ? files[full] : "");
        if (expectedGeneration !== generation) return;
        if (next === null || next === undefined) return;
        files[full] = String(next);
        write(`Saved ${name}. Run it with python ${name}.`);
      },
    },
    rm: {
      summary: "delete a file",
      run(args) {
        for (const name of args) {
          const full = resolve(name);
          if (isDir(full)) {
            // A real rm -r would delete a tree. This one cannot, so a lesson can
            // teach rm without the sandbox being able to destroy anything.
            write(`rm: ${name}: refusing to remove a directory, remove one named file at a time`);
            continue;
          }
          if (isFile(full)) delete files[full];
          else write(`rm: ${name}: no such file`);
        }
      },
    },
    echo: {
      summary: "print text",
      run(args) {
        write(args.join(" "));
      },
    },
    head: {
      summary: "print the first lines of a file",
      run(args) {
        let count = 10;
        let name = null;
        for (let index = 0; index < args.length; index += 1) {
          if (args[index] === "-n") {
            count = Number(args[index + 1]) || 10;
            index += 1;
          } else {
            name = args[index];
          }
        }
        const full = name ? resolve(name) : null;
        if (!full || !isFile(full)) {
          write(`head: ${name ?? ""}: no such file`);
          return;
        }
        write(files[full].split("\n").slice(0, count).join("\n"));
      },
    },
    wc: {
      summary: "count lines, words and characters",
      run(args) {
        const name = args.find((argument) => argument !== "-l" && argument !== "-w");
        const full = name ? resolve(name) : null;
        if (!full || !isFile(full)) {
          write(`wc: ${name ?? ""}: no such file`);
          return;
        }
        const body = files[full];
        // Lines are counted as newlines, which is what wc does. Splitting on
        // "\n" and taking the length counts a trailing newline as an extra blank
        // line, so a file ending in a newline reported one line too many.
        const lines = (body.match(/\n/g) ?? []).length;
        const words = body.split(/\s+/).filter(Boolean).length;
        write(`${lines} ${words} ${body.length} ${name}`);
      },
    },
    grep: {
      summary: "find lines containing some text",
      run(args) {
        const pattern = args[0];
        const name = args[1];
        if (!pattern) {
          write("grep: tell me what to look for, like grep error notes.txt");
          return;
        }
        const full = name ? resolve(name) : null;
        if (!full || !isFile(full)) {
          write(`grep: ${name ?? ""}: no such file`);
          return;
        }
        let found = 0;
        files[full].split("\n").forEach((line, index) => {
          if (line.toLowerCase().includes(pattern.toLowerCase())) {
            found += 1;
            write(`${index + 1}: ${line}`);
          }
        });
        if (found === 0) write("no matches");
      },
    },
    find: {
      summary: "find files by name",
      run(args) {
        const at = args.indexOf("-name");
        const pattern = at >= 0 ? (args[at + 1] ?? "*") : "*";
        const needle = pattern.replace(/\*/g, "").toLowerCase();
        for (const path of Object.keys(files).sort()) {
          if (!needle || baseName(path).toLowerCase().includes(needle)) write(path);
        }
      },
    },
    history: {
      summary: "show the commands you have run",
      run() {
        history.forEach((entry, index) => write(`${String(index + 1).padStart(3)}  ${entry}`));
      },
    },
    date: {
      summary: "print a date",
      run() {
        write(new Date().toString());
      },
    },
    whoami: {
      summary: "print who you are",
      run() {
        write("student");
      },
    },
    clear: {
      summary: "clear the screen",
      run() {
        transcript.length = 0;
      },
    },
    man: {
      summary: "explain one command",
      run(args) {
        const command = COMMANDS[args[0]];
        if (!command) {
          write(`No manual entry for ${args[0] ?? ""}. Try help.`);
          return;
        }
        write(`${args[0]}: ${command.summary}`);
      },
    },
  };

  function promptMark() {
    if (mode === "block") return "...";
    if (mode === "python") return ">>>";
    return "$";
  }

  // `python -c "..."` keeps everything after -c. The outer quotes are only
  // removed when they wrap the whole program; quotes inside are the student's
  // Python and are never touched.
  function extractPythonCommand(raw) {
    const match = String(raw).match(/^python\s+-c\s+([\s\S]+)$/);
    if (!match) return null;
    let source = match[1].trim();
    const first = source[0];
    if (
      (first === '"' || first === "'") &&
      source.length > 1 &&
      source.endsWith(first)
    ) {
      source = source.slice(1, -1);
    }
    return source;
  }

  async function collectInput(code) {
    if (typeof requestInput !== "function") return "";
    const calls = code.match(/\binput\s*\(/g) ?? [];
    if (calls.length === 0) return "";
    const values = [];
    for (let index = 0; index < calls.length; index += 1) {
      const value = await requestInput(`Program input ${index + 1}:`);
      if (value === null || value === undefined) {
        throw new Error("Input cancelled.");
      }
      values.push(String(value));
    }
    return values.join("\n");
  }

  function withTimeout(code, stdin) {
    if (typeof runPython !== "function") {
      return Promise.reject(
        new Error("Python is not available in this terminal yet."),
      );
    }
    let timer;
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => {
        onPythonTimeout?.();
        const seconds = Math.max(1, Math.round(pythonTimeoutMs / 1000));
        reject(
          new Error(
            `Execution stopped after ${seconds} seconds. Your program may have an infinite loop.`,
          ),
        );
      }, pythonTimeoutMs);
    });
    return Promise.race([
      Promise.resolve().then(() => runPython(code, { stdin })),
      timeout,
    ]).finally(() => clearTimeout(timer));
  }

  async function runPythonSource(source, expectedGeneration = generation) {
    // The transcript and errors show what the student typed. Only the copy sent
    // to Python gets curly quotes straightened, because Android keyboards insert
    // them and Python rejects them.
    const original = String(source ?? "");
    const code = normalizePythonQuotes(original);
    try {
      const stdin = await collectInput(code);
      const output = await withTimeout(code, stdin);
      if (expectedGeneration !== generation) return;
      if (output !== undefined && output !== null && String(output).length > 0) {
        write(String(output).slice(0, MAX_OUTPUT));
      }
    } catch (error) {
      if (expectedGeneration !== generation) return;
      write(String(error?.message || "Python execution failed."));
      write(`You typed: ${original}`);
    }
  }

  async function run(line) {
    const raw = String(line ?? "");
    const trimmed = raw.trim();
    const expectedGeneration = generation;

    if (mode === "block") {
      recordInput(raw, "...");
      if (!trimmed) {
        const source = blockLines.join("\n");
        blockLines = [];
        mode = blockOrigin;
        await runPythonSource(source, expectedGeneration);
        return;
      }
      remember(trimmed);
      if (blockLines.length >= MAX_BLOCK_LINES) {
        write("That block is too long. End it with a blank line and try a shorter one.");
        blockLines = [];
        mode = blockOrigin;
        return;
      }
      blockLines.push(raw);
      return;
    }

    if (mode === "python") {
      if (!trimmed) return;
      recordInput(raw, ">>>");
      remember(trimmed);
      if (trimmed === "exit()" || trimmed === "quit()") {
        mode = "shell";
        blockLines = [];
        resetPython?.();
        write("Python mode ended.");
        return;
      }
      if (trimmed.endsWith(":")) {
        mode = "block";
        blockOrigin = "python";
        blockLines = [raw];
        return;
      }
      await runPythonSource(raw, expectedGeneration);
      return;
    }

    if (!trimmed) return;
    remember(trimmed);
    recordInput(raw, "$");

    const [name, ...args] = splitArgs(trimmed);

    if (name === "python") {
      if (args.length === 0) {
        mode = "python";
        blockLines = [];
        write("Python mode. Type Python code, then exit() to leave.");
        return;
      }
      const commandSource = extractPythonCommand(trimmed);
      if (commandSource !== null) {
        await runPythonSource(commandSource, expectedGeneration);
        return;
      }
      const target = args[0];
      const full = resolve(target);
      if (!isFile(full)) {
        write(`python: can't open file '${target}': No such file or directory`);
        return;
      }
      const source = files[full];
      if (!source.trim()) {
        write(`python: ${target} is empty. Add some code to the file first.`);
        return;
      }
      await runPythonSource(source, expectedGeneration);
      return;
    }

    if (looksLikePython(trimmed)) {
      if (trimmed.endsWith(":")) {
        mode = "block";
        blockOrigin = "shell";
        blockLines = [raw];
        return;
      }
      await runPythonSource(raw, expectedGeneration);
      return;
    }

    const command = COMMANDS[name];
    if (!command) {
      // Code is handled above, so reaching here means it is genuinely neither a
      // command nor Python. Keep the original text so quotes are not lost.
      write(
        `${name}: command not found. Try help, or write Python like print("Hello").`,
      );
      write(`You typed: ${raw}`);
      return;
    }
    try {
      await command.run(args);
    } catch (error) {
      write(`${name}: ${error.message}`);
    }
  }

  seed(initialFiles);

  return {
    run,
    prompt: promptMark,
    reset(next) {
      generation += 1;
      for (const key of Object.keys(files)) delete files[key];
      dirs.clear();
      dirs.add("/");
      cwd = "/";
      history.length = 0;
      transcript.length = 0;
      mode = "shell";
      blockLines = [];
      blockOrigin = "shell";
      resetPython?.();
      seed(next ?? initialFiles);
    },
    // Copied on the way out so React gets a new array and actually re-renders.
    transcript: () => [...transcript],
    cwd: () => cwd,
  };
}

export const TERMINAL_COMMANDS = [
  "help", "python", "pwd", "ls", "cd", "cat", "mkdir", "touch", "edit", "rm",
  "echo", "head", "wc", "grep", "find", "history", "date",
  "whoami", "clear", "man",
];
