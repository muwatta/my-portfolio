import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import LessonContent from "../components/academy/LessonContent";

describe("LessonContent", () => {
  it("shows the weekly plan without time estimates", () => {
    render(
      <LessonContent
        content={{
          weekly_plan: [
            { minutes: 20, label: "Warm-up", activity: "Predict the output." },
            { minutes: 60, label: "Concept studio", activity: "Read and try." },
            { minutes: 50, label: "Practice", activity: "Try another example." },
            { minutes: 45, label: "Review", activity: "Explain the result." },
          ],
        }}
      />,
    );

    expect(screen.getByRole("heading", { name: "Your weekly plan" })).toBeInTheDocument();
    expect(screen.getByText("Predict the output.")).toBeInTheDocument();
    expect(screen.getByText("Read and try.")).toBeInTheDocument();
    expect(screen.queryByText(/\b(20|50|60|45)\s*min\b/i)).not.toBeInTheDocument();
  });

  it("does not show a weekly plan when none is provided", () => {
    render(<LessonContent content={{ explanation: "Learn by doing." }} />);

    expect(
      screen.queryByRole("heading", { name: "Your weekly plan" }),
    ).not.toBeInTheDocument();
  });

  it("shows lesson goals and key concepts stored in curriculum content", () => {
    render(
      <LessonContent
        content={{
          phase: "Sensors and control",
          module: "Reading values",
          goal: "Use a loop to process each sensor reading.",
          concepts: ["iteration", "sensor readings"],
          pattern: "Read → Process → Report",
          activities: ["Run the program and compare the readings."],
          verification: ["Check the result against your prediction."],
        }}
      />,
    );

    expect(screen.getByRole("heading", { name: "Lesson goal" })).toBeInTheDocument();
    expect(screen.getByText("Use a loop to process each sensor reading.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Key concepts" })).toBeInTheDocument();
    expect(screen.getByText("iteration")).toBeInTheDocument();
    expect(screen.getByText("sensor readings")).toBeInTheDocument();
    expect(screen.getByText("Key pattern: Read → Process → Report")).toBeInTheDocument();
    expect(screen.getByText("Sensors and control · Reading values")).toBeInTheDocument();
    expect(
      screen.getByText("Run the program and compare the readings."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Check the result against your prediction."),
    ).toBeInTheDocument();
  });

  it("explains when a published lesson has no learning notes", () => {
    render(<LessonContent content={{}} />);

    expect(
      screen.getByRole("heading", { name: "Lesson content is being prepared" }),
    ).toBeInTheDocument();
  });
});
