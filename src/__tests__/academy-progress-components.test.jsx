import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ProgressBar from "../components/academy/ProgressBar";
import SegmentedProgress from "../components/academy/SegmentedProgress";

describe("Academy progress components", () => {
  it("uses semantic theme classes for the percentage bar", () => {
    render(<ProgressBar value={50} label="Course progress" />);

    expect(screen.getByRole("progressbar")).toHaveClass("bg-surface-muted");
    expect(screen.getByRole("progressbar").firstElementChild).toHaveClass(
      "bg-primary",
    );
  });

  it("renders a bounded segment for each lesson", () => {
    render(<SegmentedProgress total={4} completed={2} />);

    expect(
      screen.getByLabelText("2 of 4 lessons completed"),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("2 of 4 lessons completed").children).toHaveLength(4);
  });

  it("does not render segments when there are no lessons", () => {
    const { container } = render(<SegmentedProgress total={0} completed={0} />);

    expect(container.firstChild).toBeNull();
  });
});
