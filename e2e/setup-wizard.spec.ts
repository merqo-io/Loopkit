import type { Server } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, expect, type Page } from "@playwright/test";
import { signedInCookie, startSupabaseMock } from "./mock-supabase";

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const SHOT_DIR =
  process.env.SETUP_WIZARD_SHOTS ?? join(tmpdir(), "loopkit-setup-wizard");
const PHONE = { width: 390, height: 844 };
const DESKTOP = { width: 1280, height: 800 };

async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

async function shot(page: Page, label: string) {
  await page.screenshot({ path: join(SHOT_DIR, `${label}.png`) });
}

test.describe("setup wizard on a phone", () => {
  let server: Server;
  let listening = false;

  test.beforeAll(async () => {
    const url = new URL(SUPABASE_URL);
    server = startSupabaseMock({
      tables: {
        programs: () => [],
        cards: () => [],
        legal_check_state: () => [
          {
            email: "e2e-vendor@merqo.test",
            checked_at: new Date().toISOString(),
            is_current: true,
          },
        ],
      },
      rpc: { check_rate_limit: () => true },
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

  test("walks every step with the preview and action bar in reach, and survives a reload", async ({
    context,
    page,
    baseURL,
  }) => {
    test.setTimeout(120_000);
    const { name, value } = signedInCookie(SUPABASE_URL);
    await context.addCookies([
      { name, value, url: baseURL ?? "http://localhost:3000" },
    ]);

    const problems: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error" || msg.type() === "warning")
        problems.push(`${msg.type()}: ${msg.text()}`);
    });
    page.on("pageerror", (err) => problems.push(`pageerror: ${err.message}`));

    await page.setViewportSize(PHONE);
    await page.goto("/setup/new");

    // Step 1: Type.
    await expect(page).toHaveURL(/step=type/);
    await expect(
      page.getByText("Customer preview").filter({ visible: true }).first(),
    ).toBeVisible();
    const nextBasics = page.getByRole("button", { name: "Next: Basics" });
    await expect(nextBasics).toBeInViewport({ ratio: 1 });
    await expect(page.locator('[aria-current="step"]')).toHaveText("1. Type");
    await expectNoHorizontalScroll(page);
    await shot(page, "mobile-1-type");

    // A free vendor sees the stamp card as chosen and Pro as one collapsed,
    // read-only row.
    await expect(page.getByTestId("selected-card-type")).toContainText(
      "Stamp card",
    );
    await expect(page.getByRole("link", { name: "See Pro" })).toHaveAttribute(
      "href",
      "/dashboard/plan",
    );
    const teaser = page.getByText("Unlock more card types with Pro");
    await expect(page.getByText("Lucky draw card")).toBeHidden();
    await teaser.click();
    await expect(page.getByText("Lucky draw card")).toBeVisible();
    await expectNoHorizontalScroll(page);
    await shot(page, "mobile-1-type-open");
    await teaser.click();
    await expect(page.getByText("Lucky draw card")).toBeHidden();

    // Step 2: Basics. Next is explained, not silently disabled.
    await nextBasics.click();
    await expect(page).toHaveURL(/step=basics/);
    await expect(
      page.getByText("Customer preview").filter({ visible: true }).first(),
    ).toBeVisible();
    const nextRules = page.getByRole("button", { name: "Next: Rules" });
    await expect(nextRules).toBeInViewport({ ratio: 1 });
    await nextRules.click();
    await expect(page.getByRole("status")).toContainText(/card name/i);
    await expect(page.locator("#name")).toBeFocused();
    await expectNoHorizontalScroll(page);
    await shot(page, "mobile-2-basics");

    await page.locator("#name").fill("Kopi card");
    await page.locator("#reward_text").fill("Free kopi");

    // The pinned bar must not hide the last Basics field once scrolled to it.
    await page.locator("#reward_text").focus();
    // The document scrolls smoothly, so wait for the scroll to settle.
    await page.evaluate(() =>
      window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }),
    );
    await expect
      .poll(async () => {
        const field = await page.locator("#reward_text").boundingBox();
        const bar = await nextRules.boundingBox();
        return field && bar ? field.y + field.height <= bar.y + 1 : false;
      })
      .toBe(true);

    // A mid-wizard reload keeps the step and the typed values.
    await page.reload();
    await expect(page).toHaveURL(/step=basics/);
    await expect(page.locator("#name")).toHaveValue("Kopi card");
    await expect(page.locator("#reward_text")).toHaveValue("Free kopi");

    // Step 3: Rules.
    await page.getByRole("button", { name: "Next: Rules" }).click();
    await expect(page).toHaveURL(/step=rules/);
    await expect(
      page.getByText("Customer preview").filter({ visible: true }).first(),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Create card" }),
    ).toBeVisible();
    await expect(page.locator('[aria-current="step"]')).toHaveText("3. Rules");
    await expectNoHorizontalScroll(page);
    await shot(page, "mobile-3-rules");

    // Optional rules hide behind a closed disclosure; opening it must leave
    // the last field clear of the pinned Create bar.
    const more = page.getByText("More options (you can change these later)");
    await expect(page.locator("#expiry_days")).toBeHidden();
    await more.click();
    await expect(page.locator("#expiry_days")).toBeVisible();
    await expect(page.getByText("Stamp mark")).toBeVisible();
    await expect(page.getByText("More stamp looks with Pro")).toBeVisible();
    // The mark control must stay inside its card at phone width.
    const group = page.getByRole("radio", { name: "My photo" });
    const card = page.locator("details", { hasText: "Stamp mark" }).last();
    const [gb, cb] = await Promise.all([
      group.boundingBox(),
      card.boundingBox(),
    ]);
    expect(gb && cb ? gb.x + gb.width <= cb.x + cb.width : false).toBe(true);
    await shot(page, "mobile-3-rules-open");
    await page.locator("#reward_expiry_days").focus();
    await page.evaluate(() =>
      window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }),
    );
    const create = page.getByRole("button", { name: "Create card" });
    await expect
      .poll(async () => {
        const field = await page.locator("#reward_expiry_days").boundingBox();
        const bar = await create.boundingBox();
        return field && bar ? field.y + field.height <= bar.y + 1 : false;
      })
      .toBe(true);
    await more.click();

    // Browser Back returns to the previous step instead of leaving the wizard.
    await page.goBack();
    await expect(page).toHaveURL(/step=basics/);
    await expect(page.locator("#name")).toBeVisible();

    // Desktop keeps the sticky preview column.
    await page.setViewportSize(DESKTOP);
    await expect(
      page.getByText("Customer preview").filter({ visible: true }).first(),
    ).toBeVisible();
    await shot(page, "desktop-2-basics");
    await page.getByRole("button", { name: "Next: Rules" }).click();
    await shot(page, "desktop-3-rules");
    await more.click();
    await shot(page, "desktop-3-rules-open");
    await page.goto("/setup/new?step=type");
    await shot(page, "desktop-1-type");
    await page.getByText("Unlock more card types with Pro").click();
    await shot(page, "desktop-1-type-open");

    // Hydration or key warnings from the wizard would surface here. The two
    // filtered messages come from the stand-in (no vendor profile fixture) and
    // the global smooth-scroll setting, both unrelated to the wizard.
    expect(
      problems.filter(
        (text) =>
          !text.includes("getVendorProfile") &&
          !text.includes("scroll-behavior"),
      ),
    ).toEqual([]);
  });
});
