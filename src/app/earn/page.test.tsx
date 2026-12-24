import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const { rpc, savedCard, formProps } = vi.hoisted(() => ({
  rpc: vi.fn(),
  savedCard: vi.fn(),
  formProps: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({
  createServiceClient: vi.fn(async () => ({ rpc })),
}));
vi.mock("@/lib/shop-name", () => ({ getShopName: vi.fn(async () => "Kaya") }));
vi.mock("@/lib/saved-card", () => ({ readSavedCard: savedCard }));
vi.mock("@/components/customer-shell", () => ({
  CustomerShell: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock("./earn-form", () => ({
  EarnForm: (props: Record<string, unknown>) => {
    formProps(props);
    return null;
  },
}));

import EarnPage from "./page";
import { signStampToken } from "@/lib/stamp-token";

const order = "00560000-0000-4000-8000-000000000100";
const program = "00560000-0000-4000-8000-000000000200";
const vendor = "00560000-0000-4000-8000-000000000001";
const token = "a".repeat(32);

describe("EarnPage saved card", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("STAMP_QR_SECRET", "s".repeat(32));
    rpc.mockResolvedValue({ data: vendor, error: null });
    savedCard.mockResolvedValue({ phone: "+6591234567", token });
  });

  it.each([
    ["order", () => ({ order })],
    ["scan", () => ({ t: signStampToken(program) })],
  ])(
    "passes only the masked phone to the form on a %s link",
    async (_kind, params) => {
      renderToStaticMarkup(
        await EarnPage({ searchParams: Promise.resolve(params()) }),
      );
      expect(savedCard).toHaveBeenCalledWith(vendor);
      const props = formProps.mock.calls[0][0];
      expect(props.savedPhone).toBe("9123 ****");
      expect(JSON.stringify(props)).not.toContain("91234567");
      expect(JSON.stringify(props)).not.toContain(token);
    },
  );

  it.each([
    ["there is no saved card", () => savedCard.mockResolvedValue(null)],
    ["the lookup throws", () => savedCard.mockRejectedValue(new Error("x"))],
  ])("renders the typed form when %s", async (_label, arrange) => {
    arrange();
    renderToStaticMarkup(
      await EarnPage({ searchParams: Promise.resolve({ order }) }),
    );
    expect(formProps.mock.calls[0][0].savedPhone).toBeUndefined();
  });
});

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
