import { expect, test, type Page } from "@playwright/test";
import {
  architectureBlock,
  codeBlock,
  projectCardsBlock,
  tradeoffBlock,
} from "../fixtures/technical-blocks";

const PROMPT = "Show me the enterprise search system";

async function ask(page: Page, events: unknown[]) {
  await page.route("**/api/chat", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "text/event-stream",
      body: [...events, { type: "done" }].map((e) => `data: ${JSON.stringify(e)}\n\n`).join(""),
    });
  });
  await page.goto("/");
  await page.getByTestId("chat-composer-input").fill(PROMPT);
  await page.getByTestId("chat-composer-send").click();
}

const text = (delta: string) => ({ type: "text_delta", delta });
const block = (value: unknown) => ({ type: "ui_block", block: value });

test.describe("Technical Adaptive UI blocks (GL-71)", () => {
  test("TC-1.4b-01: cards, pipeline and flow steps render; reload restores them", async ({
    page,
  }) => {
    await ask(page, [text("Here it is."), block(projectCardsBlock), block(architectureBlock)]);
    const messages = page.getByTestId("chat-messages");
    await expect(messages.getByText("Enterprise Search", { exact: true })).toBeVisible();
    await expect(messages.getByRole("link", { name: /GitHub/ })).toHaveCount(1);
    await expect(messages.getByRole("link", { name: /GitHub/ })).toHaveAttribute(
      "rel",
      "noopener noreferrer"
    );
    await expect(messages.getByText("Query received")).toBeVisible();
    await expect(messages.getByTestId("architecture-pipeline")).toContainText("OpenSearch");

    await page.reload();
    await page
      .getByTestId("desktop-sidebar")
      .getByRole("button", { name: new RegExp(PROMPT) })
      .click();
    await expect(messages.getByText("Query received")).toBeVisible();
  });

  test("TC-1.4b-02: the trade-off table scrolls sideways at 390px", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await ask(page, [text("Trade-offs:"), block(tradeoffBlock)]);
    const scroller = page.getByTestId("tradeoff-scroll");
    await expect(scroller).toBeVisible();
    for (const header of ["Dimension", "Lambda", "ECS Fargate", "Rationale"]) {
      await expect(scroller.getByRole("columnheader", { name: header })).toBeAttached();
    }
    const metrics = await scroller.evaluate((el) => ({
      scrollable: el.scrollWidth > el.clientWidth,
    }));
    expect(metrics.scrollable).toBe(true);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("TC-1.4b-03: Copy puts the exact code on the clipboard", async ({ page }) => {
    // The OS clipboard rewrites line endings on Windows, so capture the exact string written.
    await page.addInitScript(() => {
      const win = window as unknown as { __copied?: string };
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText: (value: string) => {
            win.__copied = value;
            return Promise.resolve();
          },
        },
        configurable: true,
      });
    });
    await ask(page, [text("Code:"), block(codeBlock)]);
    const button = page.getByTestId("copy-code-button");
    await button.click();
    await expect(button).toHaveText("Copied");
    expect(await page.evaluate(() => (window as unknown as { __copied?: string }).__copied)).toBe(
      codeBlock.code
    );
    await expect(button).toHaveText("Copy", { timeout: 4000 });
  });

  test("copy failure shows 'Copy failed'", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: () => Promise.reject(new Error("denied")) },
        configurable: true,
      });
    });
    await ask(page, [text("Code:"), block(codeBlock)]);
    const button = page.getByTestId("copy-code-button");
    await button.click();
    await expect(button).toHaveText("Copy failed");
  });
});
