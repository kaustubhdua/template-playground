import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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
});
