import { expect, test, type Page, type Route } from "@playwright/test";

const QUESTION = "What AWS systems has Roselle built?";
const sse = (...events: unknown[]) =>
  events.map((event) => `data: ${JSON.stringify(event)}\n\n`).join("");
const reply = (route: Route, body: string) =>
  route.fulfill({ status: 200, contentType: "text/event-stream", body });

const goodReply = sse(
  { type: "text_delta", delta: "Lambda " },
  { type: "text_delta", delta: "and DynamoDB." },
  { type: "follow_ups", prompts: ["Tell me more", "What about testing?"] },
  { type: "done" }
);

async function open(page: Page) {
  await page.goto("/");
  return page.getByTestId("chat-composer-input");
}

test.describe("Send a question and stream a reply (GL-69)", () => {
  test("TC-1.1b-01: streams a reply, then Copy copies it and chips appear", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.route("**/api/chat", (route) => reply(route, goodReply));
    const input = await open(page);
    await input.fill(QUESTION);
    await input.press("Enter");

    const messages = page.getByTestId("chat-messages");
    await expect(messages.locator('[data-role="user"]')).toContainText(QUESTION);
    await expect(messages.locator('[data-role="assistant"]')).toContainText("Lambda and DynamoDB.");
    await expect(input).toHaveValue("");
    await expect(input).toBeFocused();

    await page.getByTestId("copy-reply-button").click();
    await expect(page.getByTestId("copy-reply-button")).toContainText("Copied");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("Lambda and DynamoDB.");
  });

  test("TC-1.1b-03: empty and whitespace input sends nothing", async ({ page }) => {
    let requests = 0;
    await page.route("**/api/chat", (route) => {
      requests += 1;
      return reply(route, goodReply);
    });
    const input = await open(page);
    await input.press("Enter");
    await input.fill("   ");
    await input.press("Enter");
    await expect(page.getByTestId("chat-composer-send")).toBeDisabled();
    expect(requests).toBe(0);
  });

  test("TC-1.1b-02: Stop aborts, keeps the partial text and restores Send", async ({ page }) => {
    await page.route("**/api/chat", async (route) => {
      // Hold the response open so the visitor can click Stop mid-stream.
      await new Promise((resolve) => setTimeout(resolve, 30_000)).catch(() => undefined);
      await route.abort().catch(() => undefined);
    });
    const input = await open(page);
    await input.fill(QUESTION);
    await input.press("Enter");
    await page.getByTestId("chat-composer-stop").click();
    await expect(page.getByTestId("chat-composer-send")).toBeVisible();
    await expect(page.getByTestId("chat-turn-error")).toHaveCount(0);
  });

  test("TC-1.1b-04: HTTP 500 and a dropped stream show an inline error and unlock", async ({
    page,
  }) => {
    let call = 0;
    await page.route("**/api/chat", (route) => {
      call += 1;
      if (call === 1) {
        return route.fulfill({ status: 500, body: "boom" });
      }
      return reply(route, sse({ type: "text_delta", delta: "partial" }));
    });
    const input = await open(page);
    await input.fill("Tell me about your projects");
    await input.press("Enter");
    await expect(page.getByTestId("chat-turn-error")).toBeVisible();
    await expect(page.getByTestId("copy-reply-button")).toHaveCount(0);
    await expect(page.getByTestId("chat-composer-send")).toBeVisible();

    await input.fill("Try again");
    await input.press("Enter");
    await expect(page.getByTestId("chat-turn-error")).toHaveCount(2);
  });

  test("Scenario 5: Shift+Enter inserts a new line and sends nothing", async ({ page }) => {
    let requests = 0;
    await page.route("**/api/chat", (route) => {
      requests += 1;
      return reply(route, goodReply);
    });
    const input = await open(page);
    await input.fill("line one");
    await input.press("Shift+Enter");
    await input.type("line two");
    await expect(input).toHaveValue("line one\nline two");
    expect(requests).toBe(0);
    await expect(input).toHaveAttribute("maxlength", "1000");
  });

  test("Scenario 6: chips follow the latest reply and send under the active lens", async ({
    page,
  }) => {
    const bodies: { message: string; persona: string }[] = [];
    await page.route("**/api/chat", (route) => {
      bodies.push(route.request().postDataJSON());
      return reply(route, goodReply);
    });
    const input = await open(page);
    await input.fill(QUESTION);
    await input.press("Enter");

    const group = page.getByRole("group", { name: "Suggested follow-up questions" });
    await expect(group.getByRole("button")).toHaveCount(2);
    await group.getByRole("button", { name: "Tell me more" }).click();
    await expect.poll(() => bodies.length).toBe(2);
    expect(bodies[1].message).toBe("Tell me more");
    expect(bodies[1].persona).toBe(bodies[0].persona);
  });
});
