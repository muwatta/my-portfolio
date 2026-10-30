import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import AcademyTerminalDock from "../components/academy/AcademyTerminalDock";
import CppEditor from "../components/academy/CppEditor";
import PythonEditor from "../components/academy/PythonEditor";
import TerminalEditor from "../components/academy/TerminalEditor";
import { separateTerminalInstructions } from "../lib/academyTerminalContent";
import { runPythonTerminal } from "../lib/pythonTerminalRuntime";
import AcademyTerminal from "../pages/AcademyTerminal";

vi.mock("../lib/pythonTerminalRuntime", () => ({
  runPythonTerminal: vi.fn(async () => "hi\n"),
  resetPythonTerminalRuntime: vi.fn(),
  terminatePythonTerminalRuntime: vi.fn(),
}));

describe("terminal lesson instructions", () => {
  it("separates TODO comments from editable source without changing other lines", () => {
    const source = [
      "# TODO: Print the three required lines, one line at a time.",
      "print('first')",
      "#notes.txt first line",
    ].join("\n");

    expect(separateTerminalInstructions(source)).toEqual({
      code: "print('first')\n#notes.txt first line",
      instructions: ["Print the three required lines, one line at a time."],
    });
  });

  it("shows Python TODO prompts outside the editable source and blocks copying", () => {
    render(
      <PythonEditor
        starterCode={"# TODO: Print the three required lines, one line at a time.\nprint('first')"}
      />,
    );

    const prompt = screen.getByText(
      "Print the three required lines, one line at a time.",
    );
    expect(prompt.closest(".select-none")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Python code editor" })).toHaveValue(
      "print('first')",
    );
    expect(fireEvent.copy(prompt)).toBe(false);
  });

  it("offers one-line-per-call input for Python programs that call input()", () => {
    render(
      <PythonEditor
        starterCode={"temperature = int(input())\nprint(temperature)"}
      />,
    );

    expect(
      screen.getByRole("textbox", { name: "Program input" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/reads one whole line/),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox", { name: "Program input" }), {
      target: { value: "12" },
    });
    expect(screen.getByRole("textbox", { name: "Program input" })).toHaveValue(
      "12",
    );
  });

  it("uses a distinct C++ terminal frame and keeps TODO prompts out of source", () => {
    render(
      <CppEditor
        starterCode={"// TODO: Explain the output before running the program.\nint main() {}"}
      />,
    );

    expect(
      screen.getByRole("region", { name: "C++ Practice Terminal" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("textbox", { name: "C++ code editor" }),
    ).toHaveValue("int main() {}");
    const prompt = screen.getByText(
      "Explain the output before running the program.",
    );
    expect(fireEvent.copy(prompt)).toBe(false);
  });

  it("uses the command-line terminal frame and protects its TODO prompt", () => {
    render(
      <TerminalEditor
        starterScript={"# TODO: List the files and read the notes.\n#notes.txt hello"}
      />,
    );

    expect(
      screen.getByRole("region", {
        name: "Command-line practice terminal",
      }),
    ).toBeInTheDocument();
    const prompt = screen.getByText("List the files and read the notes.");
    expect(prompt.closest(".select-none")).toBeInTheDocument();
    expect(fireEvent.copy(prompt)).toBe(false);
  });

  it("guides standalone terminal practice with selectable topics and runnable examples", () => {
    render(<AcademyTerminal />);

    expect(
      screen.getByRole("heading", { name: "Command-line practice" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/does not change lesson progress or award points/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /find your way around/i }),
    ).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(
      screen.getByRole("button", { name: /search and summarize/i }),
    );
    const example = screen.getByRole("button", {
      name: "grep practice notes.txt",
    });
    fireEvent.click(example);

    expect(
      screen.getByRole("textbox", { name: "Terminal command" }),
    ).toHaveValue("grep practice notes.txt");
    fireEvent.click(screen.getByRole("button", { name: "Run command" }));
    expect(screen.getByText("3: Try searching for the word practice.")).toBeInTheDocument();
  });

  it("turns off mobile keyboard helpers on the command input", () => {
    render(<AcademyTerminal />);
    const command = screen.getByRole("textbox", { name: "Terminal command" });

    expect(command).toHaveAttribute("autocapitalize", "off");
    expect(command).toHaveAttribute("autocorrect", "off");
    expect(command).toHaveAttribute("spellcheck", "false");
    expect(command).toHaveAttribute("autocomplete", "off");
  });

  it("offers Python code chips alongside shell commands", () => {
    render(<AcademyTerminal />);

    expect(screen.getByRole("button", { name: "python" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: 'print("Hello")' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "python app.py" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "pwd" })).toBeInTheDocument();
  });

  it("runs a Python line typed outside Python mode", async () => {
    render(<AcademyTerminal />);
    const command = screen.getByRole("textbox", { name: "Terminal command" });
    fireEvent.change(command, { target: { value: "print('hi')" } });
    fireEvent.click(screen.getByRole("button", { name: "Run command" }));

    expect(await screen.findByText("hi")).toBeInTheDocument();
  });

  it("opens the terminal labs as a slide-over with a C++ tab", () => {
    render(
      <AcademyTerminalDock
        open
        mode="cpp"
        onSelect={() => {}}
        onClose={() => {}}
      />,
    );

    expect(
      screen.getByRole("dialog", { name: "Academy terminal" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "C++ Practice Terminal" }),
    ).toBeInTheDocument();
  });

  it("keeps the command lab inside the same slide-over", () => {
    render(
      <AcademyTerminalDock
        open
        mode="shell"
        onSelect={() => {}}
        onClose={() => {}}
      />,
    );

    expect(
      screen.getByRole("region", { name: "Command-line practice terminal" }),
    ).toBeInTheDocument();
  });

  it("creates, edits, and runs a file without leaving the terminal", async () => {
    render(<TerminalEditor />);
    const command = screen.getByRole("textbox", { name: "Terminal command" });

    fireEvent.change(command, { target: { value: "touch app.py" } });
    fireEvent.click(screen.getByRole("button", { name: "Run command" }));
    fireEvent.change(command, { target: { value: "edit app.py" } });
    fireEvent.click(screen.getByRole("button", { name: "Run command" }));

    const editor = await screen.findByRole("textbox", {
      name: "File contents",
    });
    fireEvent.change(editor, { target: { value: "print('edited')" } });
    fireEvent.click(screen.getByRole("button", { name: "Save file" }));
    await screen.findByText(/Saved app\.py/);

    fireEvent.change(command, { target: { value: "python app.py" } });
    fireEvent.click(screen.getByRole("button", { name: "Run command" }));

    await screen.findByText("hi");
    expect(runPythonTerminal).toHaveBeenCalledWith(
      "print('edited')",
      expect.anything(),
    );
  });

  it("restores the sandbox and uses a mobile-friendly command form", () => {
    render(<AcademyTerminal />);
    const command = screen.getByRole("textbox", { name: "Terminal command" });
    fireEvent.change(command, { target: { value: "touch draft.txt" } });
    fireEvent.click(screen.getByRole("button", { name: "Run command" }));
    fireEvent.change(command, { target: { value: "ls" } });
    fireEvent.click(screen.getByRole("button", { name: "Run command" }));
    expect(screen.getByText("draft.txt")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Start over" }));
    expect(screen.queryByText("draft.txt")).not.toBeInTheDocument();
    fireEvent.change(command, { target: { value: "ls" } });
    fireEvent.click(screen.getByRole("button", { name: "Run command" }));
    const log = screen.getByRole("log", { name: "Terminal output" });
    expect(within(log).getByText("notes.txt")).toBeInTheDocument();
    expect(command.closest("form")).toHaveClass("flex-col", "sm:flex-row");
  });
});
