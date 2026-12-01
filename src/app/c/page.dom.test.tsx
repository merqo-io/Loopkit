// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("@/lib/supabase/server", () => ({
  createServerClient: vi.fn(async () => ({
    rpc: vi.fn(async () => ({ data: [] })),
  })),
}));
vi.mock("@/lib/shop-name", () => ({ getShopName: vi.fn(async () => null) }));
vi.mock("@/features/card-check", () => ({
  CheckForm: () => <div data-testid="check-form" />,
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

  it("renders the check form when a vendor param is present", async () => {
    render(await CheckPage({ searchParams: Promise.resolve({ v: "v1" }) }));

    expect(screen.getByTestId("check-form")).toBeInTheDocument();
  });
});
