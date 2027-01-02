// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  render,
  renderHook,
  within,
  screen,
  fireEvent,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";

// Heavy RHF and user-event interactions exceed vitest's 5s default when suites
// run in parallel under load (e.g. pre-push); they pass alone.
vi.setConfig({ testTimeout: 20_000 });

const { saveMock } = vi.hoisted(() => ({
  saveMock: vi.fn().mockResolvedValue({}),
}));
vi.mock("@/app/setup/actions", () => ({
  saveProgramAction: saveMock,
  changeTypeAction: vi.fn().mockResolvedValue({}),
  prepProgramAction: vi.fn().mockResolvedValue({}),
}));

const { pushMock, replaceMock, searchParamsRef } = vi.hoisted(() => ({
  pushMock: vi.fn(),
  replaceMock: vi.fn(),
  searchParamsRef: { current: new URLSearchParams() },
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, replace: replaceMock }),
  usePathname: () => "/setup/new",
  useSearchParams: () => searchParamsRef.current,
}));

import { SetupForm } from "@/app/setup/setup-form";
import { useSetupFormState } from "@/app/setup/use-setup-form-state";
import type { Program } from "@/lib/program";
import { cancelClearDraftOnArrival } from "@/app/setup/setup-draft";

// A paid vendor: every family, stamp style and the custom colour are unlocked.
function ProSetupForm(props: ComponentProps<typeof SetupForm>) {
  return (
    <SetupForm
      allowedFamilies={["stamp", "growth", "points", "chance"]}
      allowedStampStyles={["dots", "seal", "ink", "punch", "charm"]}
      allowedCustomColor
      {...props}
    />
  );
}

afterEach(() => {
  cancelClearDraftOnArrival();
});

// Create-flow only: Type/Basics/Rules are step-gated, so most tests below
// need to advance through them to reach a later step's fields. Edit mode
// (isEdit) keeps the original single-page layout and never needs these.
async function goToBasics(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Next: Basics" }));
}
async function goToRules(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Next: Rules" }));
}

// The wizard persists a draft and reads ?step=, so each test starts clean.
beforeEach(() => {
  window.localStorage.clear();
  saveMock.mockReset().mockResolvedValue({});
  pushMock.mockClear();
  replaceMock.mockClear();
  searchParamsRef.current = new URLSearchParams();
});

const stampProgram: Program = {
  id: "p1",
  name: "Coffee Stamps",
  stamps_required: 10,
  reward_text: "Free kopi",
  type: "stamp",
  config: {},
  active: true,
  expiry_days: null,
  head_start: false,
  head_start_percent: 20,
  replaced_by: null,
  carry_over_stamps: false,
  birthday_bonus_enabled: false,
};

describe("SetupForm live preview", () => {
  beforeEach(() => vi.clearAllMocks());

  it("updates the preview on every keystroke", async () => {
    const user = userEvent.setup();
    render(
      <SetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
    expect(screen.getAllByText("0/10 stamps")[0]).toBeInTheDocument();

    const stampsInput = screen.getByLabelText("Stamps required");
    await user.clear(stampsInput);
    await user.type(stampsInput, "5");

    expect(screen.getAllByText("0/5 stamps")[0]).toBeInTheDocument();
  });

  it("reflects head-start seeding in the preview when the toggle is on", async () => {
    const user = userEvent.setup();
    render(
      <SetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
    await user.click(
      screen.getByLabelText(/give new customers free stamps to start/i),
    );
    expect(screen.getAllByText("2/10 stamps")[0]).toBeInTheDocument();
  });

  it("still submits the edited controlled field values", async () => {
    const user = userEvent.setup();
    render(
      <SetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
    await goToBasics(user);
    await user.type(screen.getByLabelText("Card name"), "Coffee card");
    await user.type(screen.getByLabelText("Reward"), "Free kopi");
    await goToRules(user);
    await user.click(screen.getByRole("button", { name: "Create card" }));

    expect(saveMock).toHaveBeenCalled();
    const submitted = saveMock.mock.calls[0][1] as FormData;
    expect(submitted.get("name")).toBe("Coffee card");
    expect(submitted.get("reward_text")).toBe("Free kopi");
    expect(submitted.get("stamps_required")).toBe("10");
  });

  it("picking a preset stamp mark submits stamp_mark_mode and stamp_mark_preset", async () => {
    const user = userEvent.setup();
    render(
      <ProSetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
    // Default type/variant is already stamp/dots, so the "Stamp mark"
    // Section sits inside Rules' "More options".
    await goToBasics(user);
    await user.type(screen.getByLabelText("Card name"), "Coffee card");
    await user.type(screen.getByLabelText("Reward"), "Free kopi");
    await goToRules(user);
    await user.click(screen.getByRole("radio", { name: "Preset icon" }));
    await user.click(screen.getByRole("button", { name: "star" }));

    await user.click(screen.getByRole("button", { name: "Create card" }));

    expect(saveMock).toHaveBeenCalled();
    const submitted = saveMock.mock.calls[0][1] as FormData;
    expect(submitted.get("stamp_mark_mode")).toBe("preset");
    expect(submitted.get("stamp_mark_preset")).toBe("star");
  });

  it("defaults to Classic dots and submits an empty stamp_color when untouched", async () => {
    const user = userEvent.setup();
    render(
      <ProSetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
    await goToBasics(user);
    await user.type(screen.getByLabelText("Card name"), "Coffee card");
    await user.type(screen.getByLabelText("Reward"), "Free kopi");
    await goToRules(user);
    await user.click(screen.getByRole("button", { name: "Create card" }));

    expect(saveMock).toHaveBeenCalled();
    const submitted = saveMock.mock.calls[0][1] as FormData;
    expect(submitted.get("stamp_style")).toBe("dots");
    expect(submitted.get("stamp_color")).toBe("");
  });

  it("picking Wax seal style submits stamp_style, ungated by 'Show advanced options'", async () => {
    const user = userEvent.setup();
    render(
      <ProSetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
    await goToBasics(user);
    await user.type(screen.getByLabelText("Card name"), "Coffee card");
    await user.type(screen.getByLabelText("Reward"), "Free kopi");
    await goToRules(user);

    expect(screen.getByText("Stamp style")).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "Wax seal" }));
    await user.click(screen.getByRole("button", { name: "Create card" }));

    expect(saveMock).toHaveBeenCalled();
    const submitted = saveMock.mock.calls[0][1] as FormData;
    expect(submitted.get("stamp_style")).toBe("seal");
  });

  // A longer explicit timeout: this test's round trip through 2 style
  // picks plus 2 rounds of name/reward typing runs well within the default
  // 5000ms alone, but the full suite under coverage instrumentation slows
  // every test enough to make that ceiling flaky specifically here — the
  // single heaviest sequence of real userEvent interactions in this file.
  it("resets stamp_style to Classic dots when a new type is picked", async () => {
    const user = userEvent.setup();
    render(
      <ProSetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
    await goToBasics(user);
    await user.type(screen.getByLabelText("Card name"), "Coffee card");
    await goToRules(user);
    await user.click(screen.getByRole("radio", { name: "Wax seal" }));
    await user.click(screen.getByRole("button", { name: "← Back" }));
    await user.click(screen.getByRole("button", { name: "← Back" }));

    // Points card never renders the Stamp style Section at all (its own
    // variant === "dots" scoping gate) — switching to it and back to a
    // plain Stamp Card confirms pickStyle()'s reset without needing to
    // fill in Points card's own Basics/Rules fields at all.
    await user.click(screen.getByRole("button", { name: "Points card" }));
    await user.click(screen.getByRole("button", { name: "Stamp card" }));
    await user.click(screen.getByRole("button", { name: "Next: Basics" }));
    await user.type(screen.getByLabelText("Reward"), "Free kopi");
    await user.click(screen.getByRole("button", { name: "Next: Rules" }));
    await user.click(screen.getByRole("button", { name: "Create card" }));

    expect(saveMock).toHaveBeenCalled();
    const submitted = saveMock.mock.calls[0][1] as FormData;
    expect(submitted.get("stamp_style")).toBe("dots");
  }, 15000);
});

describe("SetupForm birthday bonus toggle", () => {
  beforeEach(() => vi.clearAllMocks());

  it("is hidden in create mode, even for a stamp program", () => {
    render(
      <SetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
    expect(
      screen.queryByText(/give a bonus stamp on a customer's birthday/i),
    ).not.toBeInTheDocument();
  });

  it("shows unchecked by default in edit mode for a stamp program, and submits true once toggled on", async () => {
    const user = userEvent.setup();
    render(
      <SetupForm
        program={stampProgram}
        isEdit={true}
        replacingId={null}
        replacingType={null}
      />,
    );
    const toggle = screen.getByLabelText(
      /give a bonus stamp on a customer's birthday/i,
    );
    expect(toggle).not.toBeChecked();

    await user.click(toggle);
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(saveMock).toHaveBeenCalled();
    const submitted = saveMock.mock.calls[0][1] as FormData;
    expect(submitted.get("birthday_bonus_enabled")).toBe("true");
  });

  it("reflects an already-enabled program's toggle state", () => {
    render(
      <SetupForm
        program={{ ...stampProgram, birthday_bonus_enabled: true }}
        isEdit={true}
        replacingId={null}
        replacingType={null}
      />,
    );
    expect(
      screen.getByLabelText(/give a bonus stamp on a customer's birthday/i),
    ).toBeChecked();
  });
});

describe("SetupForm type picker", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows the 4 family tiles on Step 1, no flat 8-tile grid", () => {
    render(
      <ProSetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
    expect(
      screen.getByRole("button", { name: "Stamp card" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Progress card" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Points card" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Lucky draw card" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Progress card · flame" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: "Lucky draw card · spin the wheel",
      }),
    ).not.toBeInTheDocument();
  });

  it("clicking a multi-style family (Growth) shows its styles and a Back link", async () => {
    const user = userEvent.setup();
    render(
      <ProSetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Progress card" }));

    expect(
      screen.getByRole("button", { name: "Progress card · flame" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Progress card · plant" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Progress card · cup" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "← Back" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Progress card" }),
    ).not.toBeInTheDocument();
  });

  it("clicking Back returns to the 4 family tiles", async () => {
    const user = userEvent.setup();
    render(
      <ProSetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Progress card" }));
    await user.click(screen.getByRole("button", { name: "← Back" }));

    expect(
      screen.getByRole("button", { name: "Stamp card" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Progress card" }),
    ).toBeInTheDocument();
  });

  it("clicking Points Club (single-style) completes selection immediately, with no Step 2", async () => {
    const user = userEvent.setup();
    render(
      <ProSetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Points card" }));

    expect(
      screen.queryByRole("button", { name: "← Back" }),
    ).not.toBeInTheDocument();
    expect(screen.getByLabelText("Points per visit")).toBeInTheDocument();
  });

  it("clicking Chance Card shows Spin the Wheel, Scratch Card, and Lucky Tap styles", async () => {
    const user = userEvent.setup();
    render(
      <ProSetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Lucky draw card" }));

    expect(
      screen.getByRole("button", { name: "Lucky draw card · spin the wheel" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Lucky draw card · scratch" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Lucky draw card · tap" }),
    ).toBeInTheDocument();
  });

  it("keeps the typed name and reward when a new style is picked", async () => {
    const user = userEvent.setup();
    render(
      <ProSetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
    await user.type(screen.getByLabelText("Card name"), "My card");
    await user.type(screen.getByLabelText("Reward"), "Free item");

    await user.click(screen.getByRole("button", { name: "Progress card" }));
    await user.click(
      screen.getByRole("button", { name: "Progress card · flame" }),
    );

    expect(screen.getByLabelText("Card name")).toHaveValue("My card");
    expect(screen.getByLabelText("Reward")).toHaveValue("Free item");
  });

  it("Flame Club style saves type=stamp with variant=flame and the flame-specific label", async () => {
    const user = userEvent.setup();
    render(
      <ProSetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Progress card" }));
    await user.click(
      screen.getByRole("button", { name: "Progress card · flame" }),
    );
    await goToBasics(user);
    expect(screen.getByText("Visits for full blaze")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Card name"), "Coffee card");
    await user.type(screen.getByLabelText("Reward"), "Free kopi");
    await goToRules(user);
    await user.click(screen.getByRole("button", { name: "Create card" }));

    expect(saveMock).toHaveBeenCalled();
    const submitted = saveMock.mock.calls[0][1] as FormData;
    expect(submitted.get("type")).toBe("stamp");
    expect(submitted.get("variant")).toBe("flame");
  });

  it("Points Club style saves type=stamp with variant=points, wider range, and points_per_visit", async () => {
    const user = userEvent.setup();
    render(
      <ProSetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Points card" }));
    await goToBasics(user);
    expect(screen.queryByLabelText("Points required")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Points per visit")).toBeInTheDocument();

    const perVisitInput = screen.getByLabelText("Points per visit");
    await user.clear(perVisitInput);
    await user.type(perVisitInput, "20");

    await user.type(screen.getByLabelText("Card name"), "Coffee Points");
    await user.type(screen.getByLabelText("Reward"), "Free drink");
    await goToRules(user);
    await user.click(screen.getByRole("button", { name: "Create card" }));

    expect(saveMock).toHaveBeenCalled();
    const submitted = saveMock.mock.calls[0][1] as FormData;
    expect(submitted.get("type")).toBe("stamp");
    expect(submitted.get("variant")).toBe("points");
    // Submitted via the new hidden input (Step 3) — buildProgramFields
    // (Task 5) recomputes the real value server-side for both new modes,
    // so this raw client-submitted number is no longer meaningful; only
    // that the form still successfully submits *something* here matters.
    expect(submitted.get("stamps_required")).toBeTruthy();
    expect(submitted.get("points_per_visit")).toBe("20");
  });

  it("Points Club defaults to catalog mode, hides stamps_required, and submits the catalog", async () => {
    const user = userEvent.setup();
    render(
      <ProSetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
    // Points Club is a single-style family (like Stamp Card) — one click
    // completes selection immediately, no style sub-step.
    await user.click(screen.getByRole("button", { name: "Points card" }));
    await goToBasics(user);

    expect(screen.queryByLabelText("Points required")).not.toBeInTheDocument();
    await user.type(screen.getByLabelText("Card name"), "Coffee Points");
    await user.type(screen.getByLabelText("Reward"), "unused");
    await goToRules(user);

    expect(screen.getByText("Points redemption")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Create card" }));

    expect(saveMock).toHaveBeenCalled();
    const submitted = saveMock.mock.calls[0][1] as FormData;
    expect(submitted.get("redemption_mode")).toBe("catalog");
    expect(JSON.parse(submitted.get("catalog") as string)).toHaveLength(2);
  });

  it("picking Payment offset submits the rate instead of a catalog", async () => {
    const user = userEvent.setup();
    render(
      <ProSetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Points card" }));
    await goToBasics(user);
    await user.type(screen.getByLabelText("Card name"), "Coffee Points");
    await user.type(screen.getByLabelText("Reward"), "unused");
    await goToRules(user);

    await user.click(screen.getByRole("radio", { name: "Points = cash" }));
    await user.click(screen.getByRole("button", { name: "Create card" }));

    expect(saveMock).toHaveBeenCalled();
    const submitted = saveMock.mock.calls[0][1] as FormData;
    expect(submitted.get("redemption_mode")).toBe("offset");
    expect(submitted.get("offset_rate_points")).toBe("100");
    expect(submitted.get("offset_rate_dollars")).toBe("1");
  });

  it("Fill the Cup style saves type=plant with variant=cup and the fill-specific label", async () => {
    const user = userEvent.setup();
    render(
      <ProSetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Progress card" }));
    await user.click(
      screen.getByRole("button", { name: "Progress card · cup" }),
    );
    await goToBasics(user);
    expect(screen.getByText("Visits to fill")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Card name"), "Fill-a-kopi");
    await user.type(screen.getByLabelText("Reward"), "Free kopi");
    await goToRules(user);
    await user.click(screen.getByRole("button", { name: "Create card" }));

    expect(saveMock).toHaveBeenCalled();
    const submitted = saveMock.mock.calls[0][1] as FormData;
    expect(submitted.get("type")).toBe("plant");
    expect(submitted.get("variant")).toBe("cup");
  });

  it("Growth family's Sprout style still saves type=plant with variant=plant and the bloom-specific label", async () => {
    const user = userEvent.setup();
    render(
      <ProSetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Progress card" }));
    await user.click(
      screen.getByRole("button", { name: "Progress card · plant" }),
    );
    await goToBasics(user);
    expect(screen.getByText("Visits to bloom")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Card name"), "Grow-a-kopi");
    await user.type(screen.getByLabelText("Reward"), "Free kopi");
    await goToRules(user);
    await user.click(screen.getByRole("button", { name: "Create card" }));

    expect(saveMock).toHaveBeenCalled();
    const submitted = saveMock.mock.calls[0][1] as FormData;
    expect(submitted.get("type")).toBe("plant");
    expect(submitted.get("variant")).toBe("plant");
  });

  it("Spin the Wheel style shows segment rows, the odds-weight tooltip, and saves segments", async () => {
    const user = userEvent.setup();
    render(
      <ProSetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Lucky draw card" }));
    await user.click(
      screen.getByRole("button", { name: "Lucky draw card · spin the wheel" }),
    );
    await goToBasics(user);

    expect(screen.getByText("Wheel segments")).toBeInTheDocument();
    expect(screen.getByText("Overall win chance: 17%")).toBeInTheDocument();
    expect(screen.getByText("≈83%")).toBeInTheDocument();
    expect(screen.getByText("≈17%")).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", {
        name: "What the number next to each prize means",
      }),
    );
    expect(
      screen.getByText(/higher numbers land more often/i),
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText("Card name"), "Spin to win");
    await user.type(screen.getByLabelText("Reward"), "Free kopi");
    await goToRules(user);
    await user.click(screen.getByRole("button", { name: "Create card" }));

    expect(saveMock).toHaveBeenCalled();
    const submitted = saveMock.mock.calls[0][1] as FormData;
    expect(submitted.get("type")).toBe("wheel");
    expect(JSON.parse(submitted.get("segments") as string)).toHaveLength(2);
  });

  it("Scratch Card style shows the cover picker and submits the chosen style", async () => {
    const user = userEvent.setup();
    render(
      <ProSetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Lucky draw card" }));
    await user.click(
      screen.getByRole("button", { name: "Lucky draw card · scratch" }),
    );
    await goToBasics(user);
    await user.type(screen.getByLabelText("Card name"), "Lucky scratch");
    await user.type(screen.getByLabelText("Reward"), "Free kopi");
    await goToRules(user);

    expect(screen.getByText("Scratch cover")).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "Sealing wax" }));
    await user.click(screen.getByRole("button", { name: "Create card" }));

    expect(saveMock).toHaveBeenCalled();
    const submitted = saveMock.mock.calls[0][1] as FormData;
    expect(submitted.get("type")).toBe("scratch");
    expect(submitted.get("scratch_cover_style")).toBe("wax");
  });

  it("stamp quick-pick chips set stamps required", async () => {
    const user = userEvent.setup();
    render(
      <ProSetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
    await goToBasics(user);
    await user.click(screen.getByRole("button", { name: "15" }));
    expect(screen.getByLabelText("Stamps required")).toHaveValue(15);
    expect(screen.getAllByText("0/15 stamps")[0]).toBeInTheDocument();
  });

  it("shows the type-picker heading and both card-details cards", () => {
    render(
      <ProSetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
    expect(screen.getByText("Choose a card type")).toBeInTheDocument();
    expect(screen.getByText("Basics")).toBeInTheDocument();
    expect(screen.getByText("Rules")).toBeInTheDocument();
  });

  it("edit mode shows the locked type label and preview together, no picker", () => {
    render(
      <ProSetupForm
        program={
          {
            id: "p1",
            name: "Coffee card",
            stamps_required: 10,
            reward_text: "Free kopi",
            type: "stamp",
            config: {},
            active: true,
            head_start: false,
            replaced_by: null,
            carry_over_stamps: false,
          } as never
        }
        isEdit
        replacingId={null}
        replacingType={null}
      />,
    );
    expect(screen.getByText("Stamp card")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Lucky draw card · tap" }),
    ).not.toBeInTheDocument();
    expect(screen.getAllByText("0/10 stamps")[0]).toBeInTheDocument();
  });

  it("shows the head-start percent input only for stamp/plant with the toggle on, and submits it", async () => {
    const user = userEvent.setup();
    render(
      <ProSetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
    await goToBasics(user);
    await user.type(screen.getByLabelText("Card name"), "Coffee card");
    await user.type(screen.getByLabelText("Reward"), "Free kopi");
    await goToRules(user);
    expect(
      screen.queryByLabelText("Head start (% of the card)"),
    ).not.toBeInTheDocument();

    await user.click(
      screen.getByLabelText(/give new customers free stamps to start/i),
    );
    const percentInput = screen.getByLabelText("Head start (% of the card)");
    expect(percentInput).toHaveValue(20);

    await user.clear(percentInput);
    await user.type(percentInput, "35");
    await user.click(screen.getByRole("button", { name: "Create card" }));

    expect(saveMock).toHaveBeenCalled();
    const submitted = saveMock.mock.calls[0][1] as FormData;
    expect(submitted.get("head_start_percent")).toBe("35");
  });
});

describe("SetupForm create-flow step wizard", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows the 3-step indicator and step 1's Next button, but no Back/Rules content yet", () => {
    render(
      <SetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
    expect(screen.getByText("1. Type")).toBeInTheDocument();
    expect(screen.getByText("2. Basics")).toBeInTheDocument();
    expect(screen.getByText("3. Rules")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Next: Basics" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Create card" }),
    ).not.toBeInTheDocument();
  });

  it("explains and focuses the name field when Next: Rules is pressed without a name", async () => {
    const user = userEvent.setup();
    render(
      <SetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
    await goToBasics(user);
    const next = screen.getByRole("button", { name: "Next: Rules" });
    expect(next).toBeEnabled();

    await user.click(next);
    expect(screen.getByRole("status")).toHaveTextContent(/card name/i);
    expect(next).toHaveAttribute("aria-describedby", "basics-hint");
    expect(screen.getByLabelText("Card name")).toHaveFocus();
    expect(screen.queryByLabelText(/reward expires after/i)).not.toBeVisible();

    await user.type(screen.getByLabelText("Card name"), "Coffee card");
    expect(screen.queryByRole("status")).toBeNull();
    await user.click(next);
    expect(screen.getByText(/^more options/i)).toBeVisible();
  });

  it("going Back from Basics to Type preserves the entered card name", async () => {
    const user = userEvent.setup();
    render(
      <SetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
    await goToBasics(user);
    await user.type(screen.getByLabelText("Card name"), "Coffee card");
    await user.click(screen.getByRole("button", { name: "← Back" }));

    expect(
      screen.getByRole("button", { name: "Next: Basics" }),
    ).toBeInTheDocument();

    await goToBasics(user);
    expect(screen.getByLabelText("Card name")).toHaveValue("Coffee card");
  });

  it("edit mode never shows the step indicator or wizard Next/Back controls", () => {
    render(
      <SetupForm
        program={stampProgram}
        isEdit={true}
        replacingId={null}
        replacingType={null}
      />,
    );
    expect(screen.queryByText("1. Type")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Next: Basics" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Save changes" }),
    ).toBeInTheDocument();
  });
});

describe("SetupForm reward expiry field", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows the reward-expiry field for a stamp card", () => {
    render(
      <SetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
    expect(screen.getByLabelText(/reward expires after/i)).toBeInTheDocument();
  });

  it("hides the reward-expiry field for a lucky card", async () => {
    const user = userEvent.setup();
    render(
      <ProSetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Lucky draw card" }));
    await user.click(
      screen.getByRole("button", { name: "Lucky draw card · tap" }),
    );
    expect(
      screen.queryByLabelText(/reward expires after/i),
    ).not.toBeInTheDocument();
  });
});

describe("SetupForm reward expiry default", () => {
  beforeEach(() => vi.clearAllMocks());

  it("pre-fills 90 days for a new stamp program", async () => {
    const user = userEvent.setup();
    render(
      <SetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
    await goToBasics(user);
    await user.type(screen.getByLabelText("Card name"), "Coffee card");
    await goToRules(user);

    expect(screen.getByLabelText(/reward expires after/i)).toHaveValue(90);
  });

  it("shows the existing blank value when editing a program with none set", () => {
    render(
      <SetupForm
        program={stampProgram}
        isEdit={true}
        replacingId={null}
        replacingType={null}
      />,
    );
    expect(screen.getByLabelText(/reward expires after/i)).toHaveValue(null);
  });
});

describe("SetupForm reward cost field", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows the reward-cost field for a stamp card in edit mode", () => {
    render(
      <SetupForm
        program={stampProgram}
        isEdit={true}
        replacingId={null}
        replacingType={null}
      />,
    );
    expect(
      screen.getByLabelText("What one reward costs you (SGD, optional)"),
    ).toBeInTheDocument();
  });

  it("prefills the input in dollars from reward_cost_cents", () => {
    render(
      <SetupForm
        program={{ ...stampProgram, reward_cost_cents: 150 }}
        isEdit={true}
        replacingId={null}
        replacingType={null}
      />,
    );
    expect(
      screen.getByLabelText("What one reward costs you (SGD, optional)"),
    ).toHaveValue("1.50");
  });

  it("submits reward_cost_dollars on save", async () => {
    const user = userEvent.setup();
    render(
      <SetupForm
        program={stampProgram}
        isEdit={true}
        replacingId={null}
        replacingType={null}
      />,
    );
    await user.type(
      screen.getByLabelText("What one reward costs you (SGD, optional)"),
      "2.4",
    );
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(saveMock).toHaveBeenCalled();
    const submitted = saveMock.mock.calls[0][1] as FormData;
    // MoneyInput reformats to two decimals on blur (clicking Save blurs it).
    expect(submitted.get("reward_cost_dollars")).toBe("2.40");
  });
});

describe("SetupForm edit-impact dialog", () => {
  beforeEach(() => vi.clearAllMocks());

  it("confirms a stamp-goal change when customers hold cards", async () => {
    render(
      <SetupForm
        program={stampProgram}
        isEdit={true}
        replacingId={null}
        replacingType={null}
        cardCount={3}
      />,
    );
    fireEvent.change(screen.getByLabelText("Stamps required"), {
      target: { value: "12" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent(
      "3 customers have a card on this program.",
    );

    fireEvent.click(screen.getByRole("button", { name: "Save the change" }));
    await waitFor(() => expect(saveMock).toHaveBeenCalledTimes(1));
  });

  it("skips the dialog when the program has no cards", async () => {
    render(
      <SetupForm
        program={stampProgram}
        isEdit={true}
        replacingId={null}
        replacingType={null}
        cardCount={0}
      />,
    );
    fireEvent.change(screen.getByLabelText("Stamps required"), {
      target: { value: "12" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("skips the dialog when nothing progress-affecting changed", async () => {
    render(
      <SetupForm
        program={stampProgram}
        isEdit={true}
        replacingId={null}
        replacingType={null}
        cardCount={5}
      />,
    );
    fireEvent.change(screen.getByLabelText("Card name"), {
      target: { value: "New name" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(screen.queryByRole("alertdialog")).toBeNull();
  });
});

function hiddenValue(container: HTMLElement, name: string) {
  return container.querySelector<HTMLInputElement>(`input[name="${name}"]`)
    ?.value;
}

describe("SetupForm Pro teaser", () => {
  it("shows a free vendor the stamp card as selected plus one read-only Pro row", async () => {
    const user = userEvent.setup();
    render(
      <SetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
    const selected = screen.getByTestId("selected-card-type");
    expect(selected).toHaveTextContent("Stamp card");
    expect(
      screen.queryByRole("button", { name: "Progress card" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Stamp card" }),
    ).not.toBeInTheDocument();

    expect(screen.getByRole("link", { name: "See Pro" })).toHaveAttribute(
      "href",
      "/dashboard/plan",
    );
    const summary = screen
      .getByText("Unlock more card types with Pro")
      .closest("summary");
    expect(summary).toHaveClass(
      "focus-visible:ring-2",
      "focus-visible:ring-ring",
      "focus-visible:ring-inset",
    );
    expect(summary).not.toHaveClass(
      "focus-visible:ring-[3px]",
      "focus-visible:ring-ring/50",
    );
    await user.click(screen.getByText("Unlock more card types with Pro"));
    expect(
      within(
        screen
          .getByText("Unlock more card types with Pro")
          .closest("details") as HTMLElement,
      ).getAllByRole("listitem"),
    ).toHaveLength(3);
    expect(screen.getByText("Points card")).toBeInTheDocument();
    expect(screen.getByText("Lucky draw card")).toBeInTheDocument();

    await user.click(screen.getByText("Progress card"));
    expect(screen.getByTestId("selected-card-type")).toBeInTheDocument();
  });

  it("shows a paid vendor every family tile and no teaser", () => {
    render(
      <ProSetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
    expect(screen.getAllByRole("button", { name: /card$/i })).toHaveLength(4);
    expect(
      screen.queryByText("Unlock more card types with Pro"),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Pro")).not.toBeInTheDocument();
  });

  it("collapses locked stamp styles to one teaser line and a disabled colour picker", () => {
    render(
      <SetupForm
        program={stampProgram}
        isEdit={true}
        replacingId={null}
        replacingType={null}
      />,
    );
    expect(
      screen.queryByRole("radio", { name: "Wax seal" }),
    ).not.toBeInTheDocument();
    // A single free style is not a choice, so the group is hidden.
    expect(
      screen.queryByRole("radio", { name: "Classic dots" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("More stamp looks with Pro")).toBeInTheDocument();
    expect(
      screen.getByText("Pick your own stamp color with Pro"),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Stamp color" })).toBeDisabled();
    expect(
      screen.queryByText(/custom colors are not available yet/i),
    ).not.toBeInTheDocument();
  });

  it("shows paid stamp styles as options and enables the colour picker", () => {
    render(
      <SetupForm
        program={stampProgram}
        isEdit={true}
        replacingId={null}
        replacingType={null}
        allowedStampStyles={["dots", "seal", "ink", "punch", "charm"]}
        allowedCustomColor={true}
      />,
    );
    expect(screen.getByRole("radio", { name: "Wax seal" })).toBeEnabled();
    expect(screen.queryByText("More stamp looks with Pro")).toBeNull();
    expect(screen.getByRole("button", { name: "Stamp color" })).toBeEnabled();
  });

  it("falls back to the stamp card when a restored draft names a locked type, style and colour", () => {
    window.localStorage.setItem(
      "loopkit:setup-draft:v1",
      JSON.stringify({
        step: 0,
        fields: {
          type: "plant",
          variant: "plant",
          name: "Drafted name",
          stampStyle: "seal",
          stampColor: "#ff0000",
        },
      }),
    );
    const { container } = render(
      <SetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
    expect(hiddenValue(container, "type")).toBe("stamp");
    expect(hiddenValue(container, "variant")).toBe("dots");
    expect(hiddenValue(container, "stamp_style")).toBe("dots");
    expect(hiddenValue(container, "stamp_color")).toBe("");
    expect(screen.getByLabelText("Card name")).toHaveValue("Drafted name");
  });

  it("settles the entitlement fallback without looping", () => {
    let renders = 0;
    const { result, rerender } = renderHook(() => {
      renders += 1;
      return useSetupFormState({
        program: { ...stampProgram, type: "wheel" },
        isEdit: false,
        replacingId: "p1",
        replacingType: "wheel",
      });
    });
    expect(result.current.type).toBe("stamp");
    expect(result.current.variant).toBe("dots");
    // A fix that kept re-triggering would keep rendering; once settled, an
    // unrelated rerender costs exactly one more render.
    const settled = renders;
    rerender();
    expect(renders).toBe(settled + 1);
  });

  it("falls back for a change-type form opened on a locked type", () => {
    const { container } = render(
      <SetupForm
        program={{ ...stampProgram, type: "wheel" }}
        isEdit={false}
        replacingId="p1"
        replacingType="wheel"
      />,
    );
    expect(hiddenValue(container, "type")).toBe("stamp");
    expect(screen.getByLabelText("Card name")).toHaveValue("Coffee Stamps");
  });

  it("keeps the typed name and reward when switching type in the change-type flow", async () => {
    const user = userEvent.setup();
    render(
      <ProSetupForm
        program={stampProgram}
        isEdit={false}
        replacingId="p1"
        replacingType="stamp"
      />,
    );
    await user.click(screen.getByRole("button", { name: "Points card" }));
    expect(screen.getByLabelText("Card name")).toHaveValue("Coffee Stamps");
    expect(screen.getByLabelText("Reward")).toHaveValue("Free kopi");
  });

  it("places stamp mark and stamp style inside Rules' More options when creating", async () => {
    const user = userEvent.setup();
    render(
      <SetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
    await goToBasics(user);
    await user.type(screen.getByLabelText("Card name"), "Coffee card");
    await goToRules(user);
    const more = screen.getByText(/^More options \(/).closest("details");
    expect(more).not.toBeNull();
    expect(more).not.toHaveAttribute("open");
    expect(more).toContainElement(screen.getByText("Stamp mark"));
    expect(more).toContainElement(screen.getByText("Stamp style"));
  });
});

describe("SetupForm preset chips", () => {
  it("sets the stamp goal by touch and keeps a 44px target on coarse pointers", async () => {
    const user = userEvent.setup();
    render(
      <SetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
    await goToBasics(user);

    const chip = screen.getByRole("button", { name: "15" });
    expect(chip).toHaveClass("pointer-coarse:h-11");
    await user.pointer({ keys: "[TouchA]", target: chip });
    expect(screen.getByLabelText("Stamps required")).toHaveValue(15);
  });
});

describe("SetupForm wizard mobile flow", () => {
  function renderNew() {
    return render(
      <SetupForm
        program={null}
        isEdit={false}
        replacingId={null}
        replacingType={null}
      />,
    );
  }

  it("shows a preview peek and marks the active step on every step", async () => {
    const user = userEvent.setup();
    renderNew();
    const active = () =>
      document.querySelector('[aria-current="step"]')?.textContent;

    expect(screen.getAllByText("Customer preview").length).toBeGreaterThan(0);
    expect(active()).toBe("1. Type");
    await goToBasics(user);
    expect(screen.getAllByText("Customer preview").length).toBeGreaterThan(0);
    expect(active()).toBe("2. Basics");
    await user.type(screen.getByLabelText("Card name"), "Kopi");
    await goToRules(user);
    expect(screen.getAllByText("Customer preview").length).toBeGreaterThan(0);
    expect(active()).toBe("3. Rules");
  });

  it("expands the compact preview on demand", async () => {
    const user = userEvent.setup();
    renderNew();
    const toggle = screen.getByRole("button", { name: "Show full preview" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    await user.click(toggle);
    expect(
      screen.getByRole("button", { name: "Hide full preview" }),
    ).toHaveAttribute("aria-expanded", "true");
  });

  it("pushes ?step= when moving between steps", async () => {
    const user = userEvent.setup();
    renderNew();
    await goToBasics(user);
    expect(pushMock).toHaveBeenCalledWith("/setup/new?step=basics");
  });

  it("opens the step named in the URL", async () => {
    searchParamsRef.current = new URLSearchParams("step=basics");
    renderNew();
    expect(screen.getByLabelText("Card name")).toBeVisible();
  });

  it("falls back to the type step for an invalid ?step=", async () => {
    searchParamsRef.current = new URLSearchParams("step=bogus");
    renderNew();
    expect(screen.getByRole("button", { name: "Next: Basics" })).toBeVisible();
    await waitFor(() =>
      expect(replaceMock).toHaveBeenCalledWith("/setup/new?step=type"),
    );
  });

  it("sends a rules deep link with no name to basics", async () => {
    searchParamsRef.current = new URLSearchParams("step=rules");
    renderNew();
    await waitFor(() =>
      expect(replaceMock).toHaveBeenCalledWith("/setup/new?step=basics"),
    );
    expect(screen.getByLabelText("Card name")).toBeVisible();
  });

  it("saves a draft and restores it on the next visit", async () => {
    const user = userEvent.setup();
    const first = renderNew();
    await goToBasics(user);
    await user.type(screen.getByLabelText("Card name"), "Kopi card");
    first.unmount();

    searchParamsRef.current = new URLSearchParams("step=basics");
    renderNew();
    await waitFor(() =>
      expect(screen.getByLabelText("Card name")).toHaveValue("Kopi card"),
    );
  });

  it("resumes the saved step when the URL has none", async () => {
    const user = userEvent.setup();
    const first = renderNew();
    await goToBasics(user);
    await user.type(screen.getByLabelText("Card name"), "Kopi card");
    first.unmount();

    renderNew();
    await waitFor(() =>
      expect(screen.getByLabelText("Card name")).toBeVisible(),
    );
    expect(replaceMock).toHaveBeenCalledWith("/setup/new?step=basics");
  });

  it("clears the draft once the card is created", async () => {
    const user = userEvent.setup();
    renderNew();
    await goToBasics(user);
    await user.type(screen.getByLabelText("Card name"), "Kopi card");
    await user.type(
      screen.getByLabelText(/reward/i, { selector: "#reward_text" }),
      "Free kopi",
    );
    await goToRules(user);
    expect(
      window.localStorage.getItem("loopkit:setup-draft:v1"),
    ).not.toBeNull();

    await user.click(screen.getByRole("button", { name: "Create card" }));
    await waitFor(() =>
      expect(window.localStorage.getItem("loopkit:setup-draft:v1")).toBeNull(),
    );
  });

  it("still works when storage throws", async () => {
    const user = userEvent.setup();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("denied");
    });
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    renderNew();
    await goToBasics(user);
    expect(screen.getByLabelText("Card name")).toBeVisible();
    vi.restoreAllMocks();
  });

  async function fillValidBasics(user: ReturnType<typeof userEvent.setup>) {
    await goToBasics(user);
    await user.type(screen.getByLabelText("Card name"), "Kopi card");
    await user.type(
      screen.getByLabelText(/reward/i, { selector: "#reward_text" }),
      "Free kopi",
    );
    await goToRules(user);
  }

  it("drops a malformed draft instead of restoring it", async () => {
    window.localStorage.setItem(
      "loopkit:setup-draft:v1",
      JSON.stringify({ step: 1, fields: { name: 42, segments: "nope" } }),
    );
    renderNew();
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Next: Basics" }),
      ).toBeVisible(),
    );
    expect(screen.getByLabelText("Card name")).toHaveValue("");
    expect(
      window.localStorage.getItem("loopkit:setup-draft:v1") ?? "",
    ).not.toContain("nope");
  });

  it("drops a draft that is not JSON", async () => {
    window.localStorage.setItem("loopkit:setup-draft:v1", "{broken");
    renderNew();
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Next: Basics" }),
      ).toBeVisible(),
    );
  });

  it("keeps the draft when the form unmounts while the save is still pending", async () => {
    const user = userEvent.setup();
    const gate: { release?: (value: object) => void } = {};
    saveMock.mockImplementationOnce(
      () => new Promise<object>((resolve) => (gate.release = resolve)),
    );
    const view = renderNew();
    await fillValidBasics(user);
    await user.click(screen.getByRole("button", { name: "Create card" }));
    view.unmount();
    expect(
      window.localStorage.getItem("loopkit:setup-draft:v1"),
    ).not.toBeNull();
    // React runs form actions one at a time, so a hung one would block later tests.
    gate.release?.({});
  });

  it("clears the draft once the browser lands on the new card", async () => {
    const user = userEvent.setup();
    const gate: { release?: (value: object) => void } = {};
    saveMock.mockImplementationOnce(
      () => new Promise<object>((resolve) => (gate.release = resolve)),
    );
    const view = renderNew();
    await fillValidBasics(user);
    await user.click(screen.getByRole("button", { name: "Create card" }));
    view.unmount();
    window.history.replaceState({}, "", "/dashboard?p=abc");
    await waitFor(
      () =>
        expect(
          window.localStorage.getItem("loopkit:setup-draft:v1"),
        ).toBeNull(),
      { timeout: 3000 },
    );
    window.history.replaceState({}, "", "/");
    gate.release?.({});
  });

  it("keeps the draft when the save reports an error", async () => {
    const user = userEvent.setup();
    saveMock.mockResolvedValueOnce({ error: "Could not save" });
    renderNew();
    await fillValidBasics(user);
    await user.click(screen.getByRole("button", { name: "Create card" }));
    await screen.findByText("Could not save");
    expect(
      window.localStorage.getItem("loopkit:setup-draft:v1"),
    ).not.toBeNull();
  });

  it("opens Rules from a deep link when the saved draft has a name, with no extra redirect", async () => {
    window.localStorage.setItem(
      "loopkit:setup-draft:v1",
      JSON.stringify({ step: 1, fields: { name: "Kopi card" } }),
    );
    searchParamsRef.current = new URLSearchParams("step=rules");
    renderNew();
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Create card" })).toBeVisible(),
    );
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it("shows the missing-name hint muted first, then as an error on the field", async () => {
    const user = userEvent.setup();
    renderNew();
    await goToBasics(user);
    const hint = screen.getByRole("status");
    expect(hint).toHaveClass("text-muted-foreground");
    await goToRules(user);
    expect(hint).toHaveClass("text-destructive");
    const field = screen.getByLabelText("Card name");
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(field).toHaveAttribute("aria-describedby", "basics-hint");
  });

  it("does not keep a draft for the edit flow", async () => {
    render(
      <SetupForm
        program={stampProgram}
        isEdit
        replacingId={null}
        replacingType={null}
      />,
    );
    expect(window.localStorage.getItem("loopkit:setup-draft:v1")).toBeNull();
  });
});
