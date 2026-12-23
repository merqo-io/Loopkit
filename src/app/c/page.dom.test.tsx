// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("@/lib/supabase/server", () => ({
  createServerClient: vi.fn(async () => ({
    rpc: vi.fn(async () => ({ data: [] })),
  })),
}));
const { readDeviceProof } = vi.hoisted(() => ({ readDeviceProof: vi.fn() }));
vi.mock("@/lib/customer-proof", () => ({ readDeviceProof }));
vi.mock("@/lib/shop-name", () => ({ getShopName: vi.fn(async () => null) }));
vi.mock("@/features/card-check", () => ({
  CheckForm: ({ hasSavedCard }: { hasSavedCard?: boolean }) => (
    <div data-testid="check-form" data-saved={String(hasSavedCard)} />
  ),
}));
vi.mock("@/components/customer-shell", () => ({
  CustomerShell: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

import CheckPage from "./page";

describe("CheckPage", () => {
  it("explains the next step when opened without a vendor param", async () => {
    render(await CheckPage({ searchParams: Promise.resolve({}) }));

    expect(screen.getByText(/scan the qr code/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /back to home/i })).toHaveAttribute(
      "href",
      "/",
    );
    expect(screen.queryByTestId("check-form")).not.toBeInTheDocument();
  });

  it.each([
    [null, "false"],
    ["a".repeat(32), "true"],
  ])(
    "tells the check form whether this device holds a card (%s)",
    async (proof, saved) => {
      readDeviceProof.mockResolvedValue(proof);
      render(await CheckPage({ searchParams: Promise.resolve({ v: "v1" }) }));

      expect(screen.getByTestId("check-form")).toHaveAttribute(
        "data-saved",
        saved,
      );
    },
  );
});
