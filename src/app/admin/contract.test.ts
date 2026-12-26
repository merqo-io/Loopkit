import path from "node:path";
import { checkAdminContract } from "@merqo/ui/testing";
import { expect, it, vi } from "vitest";
import { admin } from "@/lib/admin-manifest";
import { ADMIN_TABS } from "./admin-frame";

vi.mock("next/navigation", () => ({ usePathname: () => "/admin" }));

// The portal has no vendor page yet. Naming that one problem keeps every other
// rule enforced, and fails here once the page exists so the list gets emptied.
const KNOWN_GAPS = ["no vendor detail page: add vendors/[id]/page.tsx"];

it("meets the admin portal standard apart from the missing vendor page", () => {
  expect(
    checkAdminContract({
      manifest: admin,
      tabs: ADMIN_TABS,
      adminDir: path.resolve(process.cwd(), "src/app/admin"),
    }),
  ).toEqual(KNOWN_GAPS);
});
