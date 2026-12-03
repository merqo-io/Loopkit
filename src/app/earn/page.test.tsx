import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({
  createServiceClient: vi.fn(async () => ({ rpc: vi.fn() })),
}));
vi.mock("@/lib/shop-name", () => ({ getShopName: vi.fn() }));
vi.mock("@/components/customer-shell", () => ({
  CustomerShell: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock("./earn-form", () => ({ EarnForm: () => null }));

import EarnPage from "./page";

describe("EarnPage stamp link", () => {
  beforeEach(() => {
    vi.stubEnv("STAMP_QR_SECRET", "");
  });

  it("shows the invalid-code state when the signing secret is missing", async () => {
    const ui = await EarnPage({
      searchParams: Promise.resolve({ t: "abc.def" }),
    });
    expect(renderToStaticMarkup(ui)).toContain(
      "This stamp code isn&#x27;t valid",
    );
  });
});
