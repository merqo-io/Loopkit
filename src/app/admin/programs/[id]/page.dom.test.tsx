// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("not-found");
  }),
  useRouter: () => ({ refresh: vi.fn() }),
}));
vi.mock("@/lib/admin", () => ({ requireAdmin: vi.fn(async () => ({})) }));
vi.mock("@/lib/admin-data", () => ({ getProgramDetail: vi.fn() }));

import { getProgramDetail } from "@/lib/admin-data";
import AdminProgramDetailPage, { metadata } from "./page";

describe("AdminProgramDetailPage", () => {
  it("sets a page title", () => {
    expect(metadata.title).toBe("Program");
  });

  it.each([
    ["seng@shop.sg", "seng@shop.sg"],
    [null, "Not set"],
  ])("links the vendor (%s) to their page", async (email, name) => {
    vi.mocked(getProgramDetail).mockResolvedValueOnce({
      program: {
        id: "p1",
        name: "Kopi Club",
        active: true,
        stamps_required: 8,
        reward_text: "free kopi",
        created_at: "2026-01-01T00:00:00Z",
      },
      vendor_id: "v1",
      vendor_email: email,
      cards: [],
      events: [],
    });

    render(
      await AdminProgramDetailPage({
        params: Promise.resolve({ id: "p1" }),
      }),
    );

    expect(screen.getByRole("link", { name })).toHaveAttribute(
      "href",
      "/admin/vendors/v1",
    );
  });
});
