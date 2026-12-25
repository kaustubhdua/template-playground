import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, useLocation } from "react-router-dom";
import LearnContent from "../../components/Content";
import fetchContent from "../../utils/fetchContent";

vi.mock("../../utils/fetchContent", () => ({
  default: vi.fn(),
}));

const LocationProbe = () => {
  const location = useLocation();
  return <output data-testid="location">{location.pathname}</output>;
};

const renderLesson = () =>
  render(
    <MemoryRouter initialEntries={["/learn/intro"]}>
      <LearnContent file="intro.md" />
      <LocationProbe />
    </MemoryRouter>,
  );

describe("LearnContent loading errors", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows an accessible error with retry and exit actions after a fetch failure", async () => {
    vi.mocked(fetchContent).mockRejectedValueOnce(new Error("offline"));

    renderLesson();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unable to load this lesson",
    );
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Exit learning" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Next" })).not.toBeInTheDocument();
  });

  it("re-fetches the lesson when Retry is selected and restores the lesson content", async () => {
    vi.mocked(fetchContent)
      .mockRejectedValueOnce(new Error("temporary network failure"))
      .mockResolvedValueOnce("# Lesson recovered");

    renderLesson();

    fireEvent.click(await screen.findByRole("button", { name: "Retry" }));

    await waitFor(() => {
      expect(fetchContent).toHaveBeenCalledTimes(2);
    });
    expect(await screen.findByRole("heading", { name: "Lesson recovered" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeInTheDocument();
  });

  it("returns to the playground when Exit learning is selected from the error state", async () => {
    vi.mocked(fetchContent).mockRejectedValueOnce(new Error("offline"));

    renderLesson();

    fireEvent.click(await screen.findByRole("button", { name: "Exit learning" }));

    expect(screen.getByTestId("location")).toHaveTextContent("/");
  });

  it("ignores a stale response when the lesson file changes before it resolves", async () => {
    let resolveStaleRequest!: (content: string) => void;
    const staleRequest = new Promise<string>((resolve) => {
      resolveStaleRequest = resolve;
    });

    vi.mocked(fetchContent)
      .mockReturnValueOnce(staleRequest)
      .mockResolvedValueOnce("# Current lesson");

    const { rerender } = renderLesson();

    await waitFor(() => {
      expect(fetchContent).toHaveBeenNthCalledWith(1, "intro.md");
    });

    rerender(
      <MemoryRouter initialEntries={["/learn/module1"]}>
        <LearnContent file="module1.md" />
        <LocationProbe />
      </MemoryRouter>,
    );

    expect(fetchContent).toHaveBeenCalledTimes(2);
    expect(fetchContent).toHaveBeenNthCalledWith(2, "module1.md");
    expect(
      await screen.findByRole("heading", { name: "Current lesson" }),
    ).toBeInTheDocument();

    await act(async () => {
      resolveStaleRequest("# Stale lesson");
      await staleRequest;
    });

    expect(
      screen.queryByRole("heading", { name: "Stale lesson" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Current lesson" }),
    ).toBeInTheDocument();
  });
});
