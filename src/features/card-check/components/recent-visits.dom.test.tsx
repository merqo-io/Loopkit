// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { RecentVisits } from "./recent-visits";

const visit = {
  id: "e1",
  label: "Stamp added",
  programName: null,
  createdAt: "2026-03-01T16:30:00+00:00",
};

describe("RecentVisits", () => {
  it("renders nothing without visits", () => {
    const { container } = render(<RecentVisits visits={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("lists visits under a heading with Singapore dates", () => {
    render(
      <RecentVisits
        visits={[
          visit,
          { ...visit, id: "e2", label: "Visit", programName: "Coffee" },
        ]}
      />,
    );
    expect(
      screen.getByRole("heading", { name: "Recent visits" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    // 16:30 UTC is already the next day in Singapore.
    expect(screen.getAllByText(/2 Mar/)).toHaveLength(2);
    expect(screen.getByText("Coffee")).toBeInTheDocument();
  });
});
