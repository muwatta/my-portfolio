import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import PythonEditor from "../components/academy/PythonEditor";

class MockWorker {
  static lastMessage;
  static response = { output: "12", images: [] };

  constructor() {
    this.onmessage = null;
    this.onerror = null;
  }

  postMessage(message) {
    MockWorker.lastMessage = message;
    this.onmessage?.({
      data: { type: "result", id: message.id, ...MockWorker.response },
    });
  }

  terminate() {}
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  MockWorker.response = { output: "12", images: [] };
});

describe("Python practice terminal input", () => {
  it("sends entered input lines to the Python worker", async () => {
    vi.stubGlobal("Worker", MockWorker);
    render(
      <PythonEditor starterCode={"temperature = int(input())\nprint(temperature)"} />,
    );

    fireEvent.change(screen.getByRole("textbox", { name: "Program input" }), {
      target: { value: "12\n" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Run Python" }));

    await waitFor(() => {
      expect(MockWorker.lastMessage).toMatchObject({
        code: "temperature = int(input())\nprint(temperature)",
        stdin: "12\n",
      });
      expect(screen.getByRole("status")).toHaveTextContent("12");
    });
  });

  it("renders charts returned by the Python worker", async () => {
    vi.stubGlobal("Worker", MockWorker);
    MockWorker.response = {
    output: "Chart ready",
    images: ["data:image/png;base64,abc"],
    };
    render(
    <PythonEditor
      starterCode={"import matplotlib.pyplot as plt\nplt.plot([1, 2])"}
    />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Run Python" }));

    expect(
    await screen.findByRole("img", { name: "Generated chart 1" }),
    ).toHaveAttribute("src", "data:image/png;base64,abc");
  });
});
