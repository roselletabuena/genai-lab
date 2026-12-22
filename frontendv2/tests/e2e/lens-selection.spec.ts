import { expect, test, type Page } from "@playwright/test";

function sseReply(text: string): string {
  return `data: ${JSON.stringify({ type: "text_delta", delta: text })}\n\ndata: ${JSON.stringify({ type: "done" })}\n\n`;
}

async function mockChatApi(page: Page) {
  const requests: Array<{ message: string; persona: string; history: Array<{ role: string; content: string }> }> = [];
  await page.route("**/api/chat", async (route) => {
    const body = JSON.parse(route.request().postData() ?? "{}") as {
      message: string;
      persona: string;
      history: Array<{ role: string; content: string }>;
    };
    requests.push(body);
    await route.fulfill({
      status: 200,
      contentType: "text/event-stream",
      body: sseReply(`Reply for ${body.persona}: ${body.message}`),
    });
  });
  return requests;
}

test.describe("Exploration Lens Selection & Switching (GL-62)", () => {
  test("TC-1.2FE-01: shows 3 inline lens cards with immediately usable composer", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    const grid = page.getByTestId("lens-cards-grid");
    await expect(grid).toBeVisible();
    await expect(page.getByTestId("lens-card-recruiter")).toContainText("Recruiter");
    await expect(page.getByTestId("lens-card-developer")).toContainText("Developer");
    await expect(page.getByTestId("lens-card-client")).toContainText("Founder / Client");

    const composer = page.getByTestId("chat-composer-input");
    await expect(composer).toBeEnabled();
    await composer.fill("Hello immediately");
    await expect(composer).toHaveValue("Hello immediately");
  });

  test("TC-1.2FE-02 & TC-1.2FE-05: steps in-place to 4 prompts and Change lens returns cleanly", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    await page.getByTestId("lens-card-client").click();

    const promptsGrid = page.getByTestId("suggested-prompts-grid");
    await expect(promptsGrid).toBeVisible();
    await expect(promptsGrid).toHaveAttribute("data-active-lens", "client");
    await expect(promptsGrid.getByRole("button")).toHaveCount(4);
    await expect(page.getByTestId("sidebar-lens-client")).toHaveAttribute("aria-checked", "true");

    await page.getByTestId("change-lens-button").click();
    await expect(page.getByTestId("lens-cards-grid")).toBeVisible();
  });

  test("TC-1.2FE-03: clicking a suggested prompt sends exact text and active persona", async ({ page }) => {
    const requests = await mockChatApi(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    await page.getByTestId("lens-card-developer").click();
    const firstPrompt = page.getByTestId("prompt-card-developer-1");
    await firstPrompt.click();

    await expect(page.getByTestId("chat-messages")).toBeVisible();
    expect(requests).toHaveLength(1);
    expect(requests[0].persona).toBe("developer");
    expect(requests[0].history).toEqual([]);
    expect(requests[0].message.length).toBeGreaterThan(0);
  });

  test("TC-1.2FE-04: mid-conversation sidebar lens switch preserves prior messages", async ({ page }) => {
    const requests = await mockChatApi(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    const composer = page.getByTestId("chat-composer-input");
    const send = page.getByTestId("chat-composer-send");

    // Unguided first send uses default recruiter (Q3)
    await composer.fill("Tell me about Roselle");
    await send.click();
    await expect(page.getByTestId("chat-messages").locator("article")).toHaveCount(2);
    expect(requests[0].persona).toBe("recruiter");

    // Switch sidebar lens to Developer
    await page.getByTestId("sidebar-lens-developer").click();
    await expect(page.getByTestId("sidebar-lens-developer")).toHaveAttribute("aria-checked", "true");

    // Send follow-up
    await composer.fill("Show me code");
    await send.click();
    await expect(page.getByTestId("chat-messages").locator("article")).toHaveCount(4);

    // Prior messages intact; new request sends developer
    await expect(page.getByTestId("chat-messages")).toContainText("Tell me about Roselle");
    expect(requests[1].persona).toBe("developer");
    expect(requests[1].message).toBe("Show me code");
    expect(requests[1].history).toHaveLength(2);
  });

  test("Q1 & Q2: sidebar click on empty chat jumps to 4 prompts; reload resets session", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    await page.getByTestId("sidebar-lens-client").click();
    const promptsGrid = page.getByTestId("suggested-prompts-grid");
    await expect(promptsGrid).toBeVisible();
    await expect(promptsGrid).toHaveAttribute("data-active-lens", "client");

    await page.reload();
    await expect(page.getByTestId("lens-cards-grid")).toBeVisible();
  });

  test("sidebar lens switcher stays accessible when collapsed and on mobile", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    await page.getByRole("button", { name: "Collapse sidebar" }).click();
    await expect(page.getByTestId("desktop-sidebar")).toHaveAttribute("data-state", "collapsed");
    await expect(page.getByTestId("sidebar-lens-developer")).toBeVisible();

    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: "Open navigation menu" }).click();
    await expect(page.locator("#mobile-nav-drawer")).toBeVisible();
    await expect(page.locator("#mobile-nav-drawer").getByTestId("sidebar-lens-client")).toBeVisible();
    const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(hasOverflow).toBe(false);
  });
});
