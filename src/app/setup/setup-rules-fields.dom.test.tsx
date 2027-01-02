// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SetupRulesFields } from "@/app/setup/setup-rules-fields";
import type { Program } from "@/lib/program";

type Props = Parameters<typeof SetupRulesFields>[0];

function setup(
  over: Partial<Props["controller"]> = {},
  props: Partial<Props> = {},
) {
  const controller = {
    state: { error: null },
    pending: false,
    type: "stamp",
    headStart: false,
    setHeadStart: vi.fn(),
    headStartPercent: 20,
    setHeadStartPercent: vi.fn(),
    carryOverStamps: false,
    setCarryOverStamps: vi.fn(),
    showCarryOverOption: false,
    birthdayBonusEnabled: false,
    setBirthdayBonusEnabled: vi.fn(),
    isCreateFlow: true,
    setStep: vi.fn(),
    editImpactLines: null,
    ...over,
  } as Props["controller"];
  return {
    controller,
    ...render(
      <form>
        <SetupRulesFields
          controller={controller}
          program={null}
          isEdit={false}
          replacingId={null}
          prepping={false}
          {...props}
        />
      </form>,
    ),
  };
}

const details = (c: HTMLElement) =>
  c.querySelector("details") as HTMLDetailsElement;

describe("SetupRulesFields disclosure", () => {
  it("is closed in the create flow and keeps closed fields mounted and submittable", () => {
    const { container } = setup();
    expect(details(container).open).toBe(false);
    expect(
      screen.getByText("More options (you can change these later)"),
    ).toBeVisible();
    const form = container.querySelector("form") as HTMLFormElement;
    expect(new FormData(form).get("reward_expiry_days")).toBe("90");
    expect(new FormData(form).get("head_start")).toBe("false");
  });

  it("draws a full-strength focus ring inside the disclosure summary", () => {
    const { container } = setup();
    const summary = container.querySelector("summary");
    expect(summary).toHaveClass(
      "focus-visible:ring-2",
      "focus-visible:ring-ring",
      "focus-visible:ring-inset",
    );
    expect(summary).not.toHaveClass(
      "focus-visible:ring-[3px]",
      "focus-visible:ring-ring/50",
    );
  });

  it("is open in edit, replace and prep flows", () => {
    for (const props of [
      { isEdit: true },
      { replacingId: "p0" },
      { prepping: true },
    ] as Partial<Props>[]) {
      const { container, unmount } = setup({ isCreateFlow: false }, props);
      expect(details(container).open).toBe(true);
      unmount();
    }
  });

  it("auto-opens when a field inside is invalid", () => {
    const { container } = setup();
    fireEvent(
      screen.getByLabelText(/card runs out after/i),
      new Event("invalid", { bubbles: false }),
    );
    expect(details(container).open).toBe(true);
  });

  it("renders the advanced slot at the top of the disclosure", () => {
    const { container } = setup({}, { advanced: <p>Advanced slot</p> });
    expect(details(container).querySelector("div > p")).toHaveTextContent(
      "Advanced slot",
    );
  });

  it("shows reward cost only when editing a stamp card", () => {
    const label = /what one reward costs you/i;
    const create = setup();
    expect(screen.queryByLabelText(label)).toBeNull();
    create.unmount();
    const edit = setup(
      { isCreateFlow: false },
      {
        isEdit: true,
        program: { reward_cost_cents: 150 } as unknown as Program,
      },
    );
    expect(screen.getByLabelText(label)).toBeInTheDocument();
    edit.unmount();
    setup({ isCreateFlow: false, type: "plant" }, { isEdit: true });
    expect(screen.queryByLabelText(label)).toBeNull();
  });

  it("uses plain copy and associates the head-start % suffix", () => {
    setup({ headStart: true });
    expect(
      screen.getByText(/counted from the day a customer joins/i),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText("Head start (% of the card)"),
    ).toHaveAccessibleDescription("%");
  });

  it("goes back a step and shows server errors as an alert", async () => {
    const { controller } = setup({ state: { error: "Nope" } });
    expect(screen.getByRole("alert")).toHaveTextContent("Nope");
    await userEvent.click(screen.getByRole("button", { name: "← Back" }));
    expect(controller.setStep).toHaveBeenCalledWith(1);
    expect(screen.getByRole("button", { name: "Create card" })).toBeVisible();
  });

  it("removes its invalid listener on unmount", () => {
    const { container, unmount } = setup();
    const el = details(container);
    const remove = vi.spyOn(el, "removeEventListener");
    unmount();
    expect(remove).toHaveBeenCalledWith("invalid", expect.any(Function), true);
  });

  it("hides reward cost in the replace and prep flows", () => {
    const label = /what one reward costs you/i;
    const replace = setup({ isCreateFlow: false }, { replacingId: "p0" });
    expect(screen.queryByLabelText(label)).toBeNull();
    replace.unmount();
    setup({ isCreateFlow: false }, { prepping: true });
    expect(screen.queryByLabelText(label)).toBeNull();
  });

  it("uses the plant head-start label and a flow-aware description", () => {
    const plant = setup({ type: "plant" });
    expect(
      screen.getByLabelText(/^Start new customers part-way/),
    ).toBeInTheDocument();
    expect(screen.getByText(/open more options/i)).toBeInTheDocument();
    plant.unmount();
    setup({ isCreateFlow: false }, { isEdit: true });
    expect(screen.queryByText(/open more options/i)).toBeNull();
  });
});
