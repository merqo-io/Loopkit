import type { Server } from "node:http";
import { test, expect } from "@playwright/test";
import { signedInCookie, startSupabaseMock } from "./mock-supabase";

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const USER_ID = "6df824a1-9da2-4608-ad13-2400a9114ec0";
const PROGRAM_ID = "0b6c1f0a-3a53-4d0e-8f0c-9d1b7a2e4c11";
const PHONE = "+6591234567";

const PROGRAM = {
  id: PROGRAM_ID,
  name: "Coffee card",
  stamps_required: 5,
  reward_text: "Free coffee",
  type: "stamp",
  config: {},
  active: true,
  expiry_days: null,
  reward_expiry_days: null,
  reward_cost_cents: null,
  head_start: false,
  head_start_percent: 0,
  replaced_by: null,
  carry_over_stamps: false,
  birthday_bonus_enabled: false,
};
const CARD = {
  id: "7a1d9c52-2f0e-4b7a-9a43-5c2e8d6f1b20",
  program_id: PROGRAM_ID,
  phone: PHONE,
  state: {},
  stamp_count: 2,
  reward_count: 0,
  cycle_started_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
};
const CUSTOMER = {
  phone: PHONE,
  name: "Mei",
  last_seen_at: "2026-01-01T00:00:00Z",
};

// Signed in as an admin vendor with MFA cleared, against a stand-in for
// Supabase: every dashboard and admin page must render without a 5xx, an error
// boundary, a page error, a CSP violation or a 404. The stand-in answers with
// empty data, so this proves rendering, not seeded content.
test.describe("signed-in render smoke", () => {
  // One worker owns the stand-in's port for every test.
  test.describe.configure({ mode: "serial" });

  let server: Server;
  let listening = false;
  // Both off by default so the render smoke covers admin and empty states.
  let seeded = false;
  let asVendor = false;

  test.beforeAll(async () => {
    const url = new URL(SUPABASE_URL);
    server = startSupabaseMock({
      tables: {
        admins: () => (asVendor ? [] : [{ user_id: USER_ID }]),
        programs: () => (seeded ? [PROGRAM] : []),
        cards: () => (seeded ? [CARD] : []),
        customers: () => (seeded ? [CUSTOMER] : []),
        legal_check_state: () =>
          asVendor
            ? [
                {
                  email: "e2e-vendor@merqo.test",
                  checked_at: new Date().toISOString(),
                  is_current: true,
                },
              ]
            : [],
      },
    });
    listening = await new Promise<boolean>((resolve) => {
      server.once("error", () => resolve(false));
      server.listen(Number(url.port), url.hostname, () => resolve(true));
    });
  });

  test.afterAll(async () => {
    if (listening)
      await new Promise<void>((done) => server.close(() => done()));
  });

  test.beforeEach(() => {
    // Intentional, conditional skip: a real stack already owns the port.
    test.skip(!listening, "the Supabase stand-in could not bind its port");
  });

  test("every dashboard and admin page renders", async ({
    context,
    page,
    baseURL,
  }) => {
    const { name, value } = signedInCookie(SUPABASE_URL);
    await context.addCookies([
      { name, value, url: baseURL ?? "http://localhost:3000" },
    ]);

    const notFound: string[] = [];
    page.on("response", (response) => {
      if (
        response.request().isNavigationRequest() &&
        response.status() === 404
      ) {
        notFound.push(response.url());
      }
    });

    // Dynamic: Playwright loads specs as CJS and the helper is ESM-only.
    const { renderSmoke } = await import("@merqo/ui/testing");
    const failures = await renderSmoke(page, [
      "/dashboard",
      "/dashboard/activity",
      "/dashboard/counter",
      "/dashboard/customers",
      "/dashboard/plan",
      "/dashboard/profile",
      "/dashboard/redeem-voucher",
      "/dashboard/customers/referrals",
      "/dashboard/referrals",
      "/dashboard/settings",
      "/dashboard/stats",
      "/setup",
      "/setup/new",
      "/admin",
      "/admin/activity",
      "/admin/programs",
      "/admin/vendors",
    ]);

    expect(failures).toEqual([]);
    expect(notFound).toEqual([]);
  });

  // Tailwind 4 `space-y-*` spaces siblings with a zero-specificity
  // margin-bottom, so a margin class on the header silently removes the gap.
  test("page headings keep a gap above the content below them", async ({
    context,
    page,
    baseURL,
  }) => {
    const { name, value } = signedInCookie(SUPABASE_URL);
    await context.addCookies([
      { name, value, url: baseURL ?? "http://localhost:3000" },
    ]);

    const unseededPaths = [
      "/dashboard/activity",
      "/dashboard/customers",
      "/dashboard/customers?cohort=one-away",
      "/dashboard/customers/referrals",
      "/dashboard/plan",
      "/dashboard/profile",
      "/dashboard/redeem-voucher?token=unknown",
      "/dashboard/stats",
    ];
    const seededPaths = [
      `/dashboard/counter?p=${PROGRAM_ID}`,
      `/dashboard/customers?p=${PROGRAM_ID}`,
      `/dashboard/customers/${encodeURIComponent(PHONE)}`,
      `/dashboard/stats?p=${PROGRAM_ID}`,
    ];

    // An admin is sent to /admin, and a vendor without current terms to
    // /legal/accept.
    asVendor = true;

    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of [...unseededPaths, ...seededPaths]) {
        seeded = seededPaths.includes(path);
        await page.goto(path);
        // A redirect would measure a different page's heading.
        await expect(page).toHaveURL(new URL(path, page.url()).href);
        const header = page.locator("main header:has(h1)");
        await expect(header).toBeVisible();
        const gap = await header.evaluate((element) => {
          let next = element.nextElementSibling;
          while (next && next.getBoundingClientRect().height === 0) {
            next = next.nextElementSibling;
          }
          if (!next) return null;
          return (
            next.getBoundingClientRect().top -
            element.getBoundingClientRect().bottom
          );
        });
        expect.soft(gap, `${path} at ${width}px`).toBeGreaterThanOrEqual(24);
      }
    }
    seeded = false;
    asVendor = false;
  });

  test("a password-only admin session is sent to /mfa", async ({
    context,
    page,
    baseURL,
  }) => {
    const { name, value } = signedInCookie(SUPABASE_URL, { aal: "aal1" });
    await context.addCookies([
      { name, value, url: baseURL ?? "http://localhost:3000" },
    ]);

    await page.goto("/admin");
    await expect(page).toHaveURL(/\/mfa/);
  });
});
