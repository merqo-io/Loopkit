// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SetupBasicsFields } from "@/app/setup/setup-basics-fields";

type Controller = Parameters<typeof SetupBasicsFields>[0]["controller"];

function controller(over: Partial<Controller>): Controller {
  return {
    type: "stamp",
    variant: "dots",
    name: "",
    setName: vi.fn(),
    rewardText: "",
    setRewardText: vi.fn(),
    stampsRequired: 10,
    setStampsRequired: vi.fn(),
    pointsPerVisit: 10,
    setPointsPerVisit: vi.fn(),
    visitsToBloom: 5,
    setVisitsToBloom: vi.fn(),
    winPercent: 20,
    setWinPercent: vi.fn(),
    pityCeiling: 8,
    setPityCeiling: vi.fn(),
    segments: [
      { label: "A", weight: 1, is_reward: true },
      { label: "B", weight: 3, is_reward: false },
    ],
    segmentOddsPercent: [25, 75],
    overallOddsPercent: 25,
    updateSegment: vi.fn(),
    addSegment: vi.fn(),
    removeSegment: vi.fn(),
    ...over,
  } as Controller;
}

describe("SetupBasicsFields", () => {
  it("exposes the selected preset with aria-pressed and picks on click", async () => {
    const setStampsRequired = vi.fn();
    render(
      <SetupBasicsFields controller={controller({ setStampsRequired })} />,
    );
    const group = screen.getByRole("group", {
      name: "Quick picks for stamps required",
    });
    expect(group.querySelector('[aria-pressed="true"]')).toHaveTextContent(
      "10",
    );
    await userEvent.click(screen.getByRole("button", { name: "15" }));
    expect(setStampsRequired).toHaveBeenCalledWith(15);
  });

  it("ties each segment's odds readout to its weight input and reports the reward toggle state", () => {
    render(<SetupBasicsFields controller={controller({ type: "wheel" })} />);
    const weights = screen.getAllByLabelText("Odds weight");
    expect(weights[0]).toHaveAccessibleDescription("≈25%");
    expect(screen.getByRole("button", { name: "Reward" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "No win" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });
});
