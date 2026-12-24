import { expect, test, type Page } from "@playwright/test";
import { metricsBlock, skillsBlock, timelineBlock } from "../fixtures/career-blocks";

async function ask(page: Page, events: unknown[]) {
  await page.route("**/api/chat", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "text/event-stream",
      body: [...events, { type: "done" }].map((e) => `data: ${JSON.stringify(e)}\n\n`).join(""),
    });
  });
  await page.goto("/");
  await page.getByTestId("chat-composer-input").fill("Tell me about your experience");
  await page.getByTestId("chat-composer-send").click();
}

const text = (delta: string) => ({ type: "text_delta", delta });
const block = (value: unknown) => ({ type: "ui_block", block: value });

test.describe("Career Adaptive UI blocks (GL-65)", () => {
  test("TC-1.4a-01: blocks render below the prose and survive a reload", async ({ page }) => {
    await ask(page, [text("Here is a summary."), block(metricsBlock), block(skillsBlock)]);
    const messages = page.getByTestId("chat-messages");
    await expect(messages).toContainText("Here is a summary.");
    await expect(messages.getByText("-42%")).toBeVisible();
    await expect(messages.getByText("SAA-C03")).toBeVisible();

    await page.reload();
    await page
      .getByTestId("desktop-sidebar")
      .getByRole("button", { name: /Tell me about your experience/ })
      .click();
    await expect(messages.getByText("-42%")).toBeVisible();
  });

  test("TC-1.4a-02: timeline rows expand one at a time and collapse", async ({ page }) => {
    await ask(page, [text("Timeline:"), block(timelineBlock)]);
    const first = page.getByRole("button", { name: /Senior Software Engineer/ });
    const second = page.getByRole("button", { name: /Full-Stack Developer/ });
    await expect(first).toHaveAttribute("aria-expanded", "true");
    await expect(second).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByText("Introduced typed contracts")).toBeHidden();

    await second.click();
    await expect(second).toHaveAttribute("aria-expanded", "true");
    await expect(first).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByText("Introduced typed contracts")).toBeVisible();
    await expect(page.getByText("TypeScript", { exact: true })).toBeVisible();

    await second.press("Enter");
    await expect(second).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByText("Introduced typed contracts")).toBeHidden();
  });

  test("TC-1.4a-03/04: invalid blocks are skipped and markup never executes", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("dialog", (dialog) => errors.push(dialog.message()));

    await ask(page, [
      text("<script>alert(1)</script>"),
      block({ type: "unknown_block" }),
      block({ type: "skills_certs", id: "broken" }),
    ]);
    const messages = page.getByTestId("chat-messages");
    await expect(messages).toContainText("<script>alert(1)</script>");
    await expect(messages.locator("script")).toHaveCount(0);
    await expect(messages.getByTestId("adaptive-blocks")).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("SC-005: blocks cause no horizontal scrolling at 375px", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await ask(page, [block(metricsBlock), block(timelineBlock), block(skillsBlock), text("Ok.")]);
    await expect(page.getByTestId("adaptive-blocks")).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
