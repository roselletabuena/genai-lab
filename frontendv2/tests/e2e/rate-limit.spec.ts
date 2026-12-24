import { expect, test, type Page } from "@playwright/test";

const sse = (text: string) => ({
  status: 200,
  contentType: "text/event-stream",
  body: `data: {"type":"text_delta","delta":"${text}"}\n\ndata: {"type":"done"}\n\n`,
});

async function send(page: Page, text: string) {
  await page.getByTestId("chat-composer-input").fill(text);
  await page.getByTestId("chat-composer-send").click();
}

test.describe("Rate-limit notice (GL-68)", () => {
  test("TC-1.6aFE-01/02: 429 shows a friendly notice and keeps prior messages", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
    let calls = 0;
    await page.route("**/api/chat", (route) => {
      calls += 1;
      if (calls <= 2) {
        return route.fulfill(sse(`Answer ${calls}`));
      }
      return route.fulfill({
        status: 429,
        contentType: "application/json",
        headers: { "Retry-After": "30" },
        body: JSON.stringify({ error: "rate_limit_exceeded" }),
      });
    });
    await page.goto("/");
    await send(page, "First question");
    await expect(page.getByTestId("chat-messages")).toContainText("Answer 1");
    await send(page, "Second question");
    await expect(page.getByTestId("chat-messages")).toContainText("Answer 2");
    await send(page, "Third question");

    const notice = page.getByTestId("limit-notice");
    await expect(notice).toContainText("Profile & Resume");
    await expect(notice).toContainText("Projects");
    await expect(page.getByTestId("chat-turn-error")).toHaveCount(0);
    const messages = page.getByTestId("chat-messages");
    for (const text of [
      "First question",
      "Answer 1",
      "Second question",
      "Answer 2",
      "Third question",
    ]) {
      await expect(messages).toContainText(text);
    }
    expect(consoleErrors.filter((e) => !e.includes("429"))).toEqual([]);
  });

  test("daily cap says to come back tomorrow", async ({ page }) => {
    await page.route("**/api/chat", (route) =>
      route.fulfill({
        status: 429,
        contentType: "application/json",
        body: JSON.stringify({ error: "daily_cap_reached" }),
      })
    );
    await page.goto("/");
    await send(page, "Hello");
    await expect(page.getByTestId("limit-notice")).toContainText(/come back tomorrow/i);
  });

  test("TC-1.6aFE-03: notice buttons open the views and the composer recovers", async ({
    page,
  }) => {
    await page.route("**/api/chat", (route) =>
      route.fulfill({
        status: 429,
        contentType: "application/json",
        body: JSON.stringify({ error: "rate_limit_exceeded" }),
      })
    );
    await page.goto("/");
    await send(page, "Hello");
    await page.getByTestId("limit-notice-projects").click();
    await expect(page.getByTestId("projects-view")).toBeVisible();
    await page
      .getByTestId("desktop-sidebar")
      .getByRole("button", { name: "Chat", exact: true })
      .click();
    await page.getByTestId("limit-notice-profile").click();
    await expect(page.getByTestId("profile-resume-view")).toBeVisible();
    await expect(page.getByTestId("chat-composer-stop")).toHaveCount(0);
  });
});
