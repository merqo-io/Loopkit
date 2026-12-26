// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

const { requireAdminMock, listActivityMock } = vi.hoisted(() => ({
  requireAdminMock: vi.fn(),
  listActivityMock: vi.fn(),
}));
vi.mock("@/lib/admin", () => ({ requireAdmin: requireAdminMock }));
vi.mock("@/lib/admin-activity", () => ({ listActivity: listActivityMock }));

import AdminActivityPage, { metadata } from "./page";

const show = async (searchParams: Record<string, string> = {}) =>
  render(
    await AdminActivityPage({ searchParams: Promise.resolve(searchParams) }),
  );

describe("AdminActivityPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireAdminMock.mockResolvedValue({});
    listActivityMock.mockResolvedValue({
      total: 1,
      rows: [
        {
          id: "a1",
          actor: "admin@merqo.dev",
          action: "set_vendor_pro",
          target: "vendor-1",
          createdAt: "2026-08-20T00:00:00Z",
        },
      ],
    });
  });

  it("gates before reading and names a retired action", async () => {
    await show();

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Activity",
    );
    expect(screen.getAllByText("Vendor Pro status changed")[0]).toBeVisible();
    expect(screen.getAllByText("admin@merqo.dev")[0]).toBeInTheDocument();
    expect(metadata.title).toBe("Activity");
  });

  it("reads nothing for a non-admin", async () => {
    requireAdminMock.mockRejectedValue(new Error("NEXT_NOT_FOUND"));

    await expect(show()).rejects.toThrow("NEXT_NOT_FOUND");
    expect(listActivityMock).not.toHaveBeenCalled();
  });

  it("passes the URL filters to the loader, the vendor included", async () => {
    await show({
      action: "loopkit.card.remove",
      from: "2026-12-01",
      to: "2026-12-02",
      vendor: "v1",
      page: "2",
    });

    expect(listActivityMock).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "loopkit.card.remove",
        from: "2026-12-01",
        to: "2026-12-02",
        vendor: "v1",
        page: 2,
      }),
    );
  });

  it("shows a failed read as a failure, not as an empty log", async () => {
    listActivityMock.mockResolvedValue(null);

    await show();

    expect(screen.getByText(/could not/i)).toBeInTheDocument();
    expect(screen.queryByText(/no activity/i)).not.toBeInTheDocument();
  });
});
