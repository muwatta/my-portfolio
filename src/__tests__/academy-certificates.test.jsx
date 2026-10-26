import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import AcademyCertificates from "../pages/AcademyCertificates";

const mocks = vi.hoisted(() => ({
  getCertificates: vi.fn(),
}));

vi.mock("../lib/academy", () => ({
  getAcademyMyCertificates: mocks.getCertificates,
}));

function renderPage() {
  return render(
    <MemoryRouter>
      <AcademyCertificates />
    </MemoryRouter>,
  );
}

describe("Academy certificates", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getCertificates.mockResolvedValue({
      data: [
        {
          id: "certificate-1",
          student_name: "Amina Student",
          course_title: "Python for AI and ML",
          score: 85,
          issued_at: "2026-10-25T08:00:00.000Z",
          certificate_number: "ATE-2026-9F4C8D1B",
        },
      ],
      error: null,
    });
  });

  it("shows certificate details, issuer, images, and print action", async () => {
    const print = vi.spyOn(window, "print").mockImplementation(() => {});
    renderPage();

    expect(await screen.findByText("Amina Student")).toBeInTheDocument();
    expect(screen.getByText("Python for AI and ML")).toBeInTheDocument();
    expect(screen.getByText("Final project score: 85/100")).toBeInTheDocument();
    expect(screen.getByText("ATE-2026-9F4C8D1B")).toBeInTheDocument();
    expect(screen.getByText(/issued/i).parentElement.querySelector("time"))
      .toHaveAttribute("dateTime", "2026-10-25T08:00:00.000Z");
    expect(screen.getByText("Abdullahi Oladipupo Musliudeen")).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "Algorise Tech Explorers" }),
    ).toHaveAttribute("src", "/images/academy-certificate-logo.png");
    expect(
      screen.getByRole("img", {
        name: "Signature of Abdullahi Oladipupo Musliudeen",
      }),
    ).toHaveAttribute("src", "/images/academy-director-signature.png");

    fireEvent.click(screen.getByRole("button", { name: /print or save as pdf/i }));
    expect(print).toHaveBeenCalledOnce();
    print.mockRestore();
  });

  it("provides a useful next step when no certificate has been earned", async () => {
    mocks.getCertificates.mockResolvedValue({ data: [], error: null });
    renderPage();

    expect(
      await screen.findByText("Your first certificate is within reach"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /view final project/i }),
    ).toHaveAttribute("href", "/academy/capstone");
  });

  it("allows retry after a certificate load error", async () => {
    mocks.getCertificates
      .mockResolvedValueOnce({
        data: null,
        error: { message: "Connection unavailable" },
      })
      .mockResolvedValueOnce({
        data: [
          {
            id: "certificate-1",
            student_name: "Amina Student",
            course_title: "Python for AI and ML",
            score: 85,
            issued_at: "2026-10-25T08:00:00.000Z",
            certificate_number: "ATE-2026-9F4C8D1B",
          },
        ],
        error: null,
      });
    renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Connection unavailable",
    );
    fireEvent.click(screen.getByRole("button", { name: /try again/i }));

    await waitFor(() =>
      expect(screen.getByText("Amina Student")).toBeInTheDocument(),
    );
    expect(mocks.getCertificates).toHaveBeenCalledTimes(2);
  });
});
