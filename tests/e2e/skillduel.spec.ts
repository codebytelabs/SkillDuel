import { expect, test, type Page } from "@playwright/test";

const BASE_URL = process.env.SKILLDUEL_BASE_URL ?? "http://localhost:3000";
const REALTIME_URL = process.env.SKILLDUEL_REALTIME_URL ?? "http://localhost:2567";
const VIEWPORTS = [
  { name: "mobile-375", width: 375, height: 812 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "desktop-1280", width: 1280, height: 800 },
  { name: "wide-1920", width: 1920, height: 1080 },
] as const;

const SEEDED_USER_ID = "10000000-0000-4000-8000-000000000001";
const SEEDED_OPPONENT_ID = "10000000-0000-4000-8000-000000000002";
const SEEDED_SQL_REFERENCE =
  "SELECT c.name, SUM(o.amount_cents)::int AS total_cents FROM customers c JOIN orders o ON o.customer_id = c.id WHERE o.status = 'paid' GROUP BY c.id, c.name ORDER BY total_cents DESC, c.name ASC LIMIT 3;";

function collectRuntimeErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (err) => {
    errors.push(`pageerror: ${err.message}`);
  });
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      errors.push(`console.error: ${msg.text()}`);
    }
  });
  return errors;
}

async function assertNoHorizontalOverflow(page: Page, contextLabel: string): Promise<void> {
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    overflow.scrollWidth,
    `Horizontal overflow detected on ${contextLabel}: scrollWidth=${overflow.scrollWidth} > innerWidth=${overflow.innerWidth}`
  ).toBeLessThanOrEqual(overflow.innerWidth + 1);
}

test.describe("SkillDuel V1 Local E2E Release Suite", () => {
  test("Landing renders Daylight Concrete #F3F3EF, CTA, zero signup wall, and no overflow across 375-1920px", async ({
    page,
  }) => {
    const errors = collectRuntimeErrors(page);

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });

      // Daylight Concrete surface background (#F3F3EF -> rgb(243, 243, 239))
      const bgColor = await page.evaluate(() => {
        const root = document.querySelector('[data-surface="concrete"]') ?? document.body;
        return getComputedStyle(root).backgroundColor;
      });
      expect(bgColor, `Expected Daylight Concrete #F3F3EF at ${vp.name}`).toBe(
        "rgb(243, 243, 239)"
      );

      // Core hero copy and primary CTA visible without signup modal
      await expect(page.getByRole("link", { name: /Play Today's Duel/i })).toBeVisible();
      await expect(page.locator("dialog[open]")).toHaveCount(0);

      // No fabricated counter or generic eyebrow kicker
      const bodyText = await page.locator("body").innerText();
      expect(bodyText).not.toContain("14,281");
      expect(bodyText).not.toContain("eyebrow");

      await assertNoHorizontalOverflow(page, `/ @ ${vp.name}`);
    }

    expect(errors, `Runtime console/page errors on /: ${errors.join(" | ")}`).toEqual([]);
  });

  test("Clicking Play Today's Duel enters /arena/... in <10s with #skillduel-arena-root visible", async ({
    page,
  }) => {
    const errors = collectRuntimeErrors(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${BASE_URL}/`, { waitUntil: "domcontentloaded" });

    const start = Date.now();
    await page.getByRole("link", { name: /Play Today's Duel/i }).click();
    await page.waitForURL(/\/arena\//, { timeout: 10_000 });
    await expect(page.locator("#skillduel-arena-root")).toBeVisible({ timeout: 10_000 });
    const elapsedMs = Date.now() - start;

    expect(elapsedMs, `Guest duel entry took ${elapsedMs}ms (must be <10000ms)`).toBeLessThan(
      10_000
    );
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await assertNoHorizontalOverflow(page, "/arena (1280px)");

    expect(errors).toEqual([]);
  });

  test("SQL Speedrun ghost mode discloses Verified Ghost and leaks zero answer keys in SSR HTML", async ({
    page,
    request,
  }) => {
    const htmlRes = await request.get(`${BASE_URL}/arena/sql-speedrun`);
    expect(htmlRes.status()).toBe(200);
    const html = await htmlRes.text();
    expect(html).toContain("skillduel-arena-root");
    expect(html).not.toContain("expected_hash");
    expect(html).not.toContain("reference_sql");

    const ghostRes = await request.get(`${REALTIME_URL}/ghosts/sql-speedrun?elo=1220`);
    if (ghostRes.ok()) {
      const ghostPayload = (await ghostRes.json()) as {
        is_ghost?: boolean;
        ghost?: { is_ghost?: boolean; disclosure?: string };
      };
      expect(ghostPayload.is_ghost).toBe(true);
      expect(ghostPayload.ghost?.is_ghost).toBe(true);
      expect(ghostPayload.ghost?.disclosure ?? "").toContain("Verified Ghost");
    }

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${BASE_URL}/arena/sql-speedrun?mode=ghost`, {
      waitUntil: "networkidle",
    });
    await expect(page.locator("#skillduel-arena-root")).toBeVisible();
    await expect(page.getByText(/Verified Ghost/i).first()).toBeVisible();
    await assertNoHorizontalOverflow(page, "/arena/sql-speedrun?mode=ghost (1280px)");
  });

  test("AI vs Real arena renders evidence image, [1]/[2] buttons, and zero leaked answers in HTML", async ({
    page,
    request,
  }) => {
    const errors = collectRuntimeErrors(page);

    const htmlRes = await request.get(`${BASE_URL}/arena/ai-vs-real`);
    expect(htmlRes.status()).toBe(200);
    const html = await htmlRes.text();
    expect(html).not.toContain("expected_hash");
    expect(html).not.toContain("reference_sql");
    expect(html).not.toContain("artifact_hint");
    expect(html).not.toContain("artifact_region");

    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(`${BASE_URL}/arena/ai-vs-real`, { waitUntil: "networkidle" });
    await expect(page.locator("#skillduel-arena-root")).toBeVisible();

    const evidenceImg = page.locator("#skillduel-arena-root img").first();
    await expect(evidenceImg).toBeVisible({ timeout: 10_000 });
    const imgLoaded = await evidenceImg.evaluate((el: HTMLImageElement) => ({
      complete: el.complete,
      naturalWidth: el.naturalWidth,
    }));
    expect(imgLoaded.complete).toBe(true);
    expect(imgLoaded.naturalWidth).toBeGreaterThan(0);

    await expect(page.getByRole("button", { name: /REAL\s*1/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /SYNTHETIC AI\s*2/i })).toBeVisible();

    await assertNoHorizontalOverflow(page, "/arena/ai-vs-real (375px)");
    expect(errors).toEqual([]);
  });

  test("Verification page /v/<matchId> displays Ed25519 badge and loaded Satori Rank Card PNG", async ({
    page,
    request,
  }) => {
    const errors = collectRuntimeErrors(page);
    let matchId = process.env.SKILLDUEL_VERIFY_MATCH_ID?.trim() ?? "";

    if (!matchId) {
      // Server-side tamper and clean verification checks against /api/matches/settle
      const settleRes = await request.post(`${BASE_URL}/api/matches/settle`, {
        data: {
          arenaSlug: "sql-speedrun",
          mode: "ranked-1v1",
          userId: SEEDED_USER_ID,
          opponentUserId: SEEDED_OPPONENT_ID,
          isGhost: true,
          submissions: [
            {
              puzzleSlug: "sql-top-spenders",
              query: SEEDED_SQL_REFERENCE,
              solveMs: 24_100,
            },
          ],
          opponentRawScore: 0,
          opponentSolveMs: 65_000,
          telemetry: {
            tabBlurCount: 0,
            tabBlurTotalMs: 0,
            pasteBursts: [],
            keystrokeIntervalsMs: [140, 165, 130, 185, 150, 160],
            solveMs: 24_100,
            rrwebEventCount: 12,
          },
          rrwebEvents: [
            { type: 2, timestamp: 1000, data: { node: {} } },
            { type: 3, timestamp: 4000, data: { source: 5, text: "SELECT" } },
          ],
        },
      });
      expect(settleRes.status()).toBe(200);
      const settled = (await settleRes.json()) as {
        matchId: string;
        verified: boolean;
        receiptSigned: boolean;
      };
      expect(settled.verified).toBe(true);
      expect(settled.receiptSigned).toBe(true);
      matchId = settled.matchId;
    }

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${BASE_URL}/v/${matchId}`, { waitUntil: "networkidle" });

    await expect(page.getByText("Ed25519 Signature Valid")).toBeVisible();

    const rankCardImg = page.locator('img[src*="/api/og/rank-card"]');
    await expect(rankCardImg).toBeVisible();
    const cardState = await rankCardImg.evaluate((el: HTMLImageElement) => ({
      complete: el.complete,
      naturalWidth: el.naturalWidth,
      naturalHeight: el.naturalHeight,
    }));
    expect(cardState.complete).toBe(true);
    expect(cardState.naturalWidth).toBe(1200);
    expect(cardState.naturalHeight).toBe(630);

    await assertNoHorizontalOverflow(page, `/v/${matchId} (1280px)`);
    expect(errors).toEqual([]);
  });

  test("B2B Talent Radar shows Candidate #9F4A, hides unopted candidates, and opens 30s Skill Reel drawer", async ({
    page,
  }) => {
    const errors = collectRuntimeErrors(page);

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(`${BASE_URL}/b2b/radar`, { waitUntil: "networkidle" });

      const bodyText = await page.locator("body").innerText();
      expect(bodyText).toContain("Candidate #9F4A");
      expect(bodyText).not.toContain("Candidate #4B2C");
      expect(bodyText).not.toContain("private@local.dev");

      await assertNoHorizontalOverflow(page, `/b2b/radar @ ${vp.name}`);
    }

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.getByText("Candidate #9F4A").first().click();
    await expect(page.getByText(/Skill Reel/i).first()).toBeVisible();
    await expect(page.getByText(/Scout Intro/i).first()).toBeVisible();

    expect(errors).toEqual([]);
  });
});
