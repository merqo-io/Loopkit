// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { VisitsBars } from "./visits-bars";
import { VisitsChart } from "./stats/visits-chart";
describe("visits bars", () => {
  const data = [
    { date: "2026-09-01", count: 0 },
    { date: "2026-09-02", count: 10 },
  ];
  it("retains zero-bar visibility, relative scale and prior-period styling", () => {
    const { container } = render(<VisitsBars data={data} priorCount={1} />);
    const bars = container.querySelectorAll<HTMLElement>(".rounded-t");
    expect(bars[0].style.height).toBe("4%");
    expect(bars[1].style.height).toBe("100%");
    expect(bars[0]).toHaveClass("bg-primary/30");
    expect(bars[1]).toHaveClass("bg-primary/70");
    expect(bars[0].title).toBe("1 Sep: 0");
  });
  it("retains Stats raw-date titles", () => {
    render(<VisitsChart data={data} />);
    expect(screen.getByTitle("2026-09-02: 10")).toBeInTheDocument();
  });
  it("renders a baseline without axes for no visits", () => {
    const { container } = render(<VisitsBars data={[]} />);
    expect(container.querySelectorAll(".rounded-t")).toHaveLength(0);
    expect(container.querySelector(".border-t")).toBeInTheDocument();
    expect(container.querySelector("span")).toBeNull();
  });
});

describe("visits bars by touch", () => {
  it("makes each bar a 44px target in a scrollable row on a coarse pointer", () => {
    render(
      <VisitsBars
        data={[
          { date: "2026-09-01", count: 3 },
          { date: "2026-09-02", count: 10 },
        ]}
      />,
    );
    const bar = screen.getByRole("button", { name: "2 Sep: 10" });
    expect(bar).toHaveClass("pointer-coarse:min-w-11");
    expect(bar.parentElement).toHaveClass("pointer-coarse:overflow-x-auto");
  });

  it("shows a bar's date and count on tap, since a title never appears on touch", async () => {
    const user = userEvent.setup();
    render(
      <VisitsBars
        data={[
          { date: "2026-09-01", count: 3 },
          { date: "2026-09-02", count: 10 },
        ]}
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Tap a bar");

    const bar = screen.getByRole("button", { name: "2 Sep: 10" });
    await user.pointer({ keys: "[TouchA]", target: bar });
    expect(screen.getByRole("status")).toHaveTextContent("2 Sep: 10");

    await user.pointer({ keys: "[TouchA]", target: bar });
    expect(screen.getByRole("status")).toHaveTextContent("Tap a bar");
  });
});
