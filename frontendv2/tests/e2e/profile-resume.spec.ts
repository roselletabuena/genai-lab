import { expect, test, type Page } from "@playwright/test";

const openProfile = (page: Page) =>
  page.getByTestId("desktop-sidebar").getByRole("button", { name: "Profile & Resume" }).click();

async function hasHorizontalOverflow(page: Page) {
  return page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth
  );
}

test.describe("Profile & Resume (GL-66)", () => {
  test("TC-1.5a-01: the sidebar entry shows the verified profile", async ({ page }) => {
    await page.goto("/");
    await openProfile(page);

    const view = page.getByTestId("profile-resume-view");
    await expect(view.getByRole("heading", { level: 1 })).toHaveText("Roselle Tabuena");
    await expect(view).toContainText("Generative AI");
    await expect(view).toContainText("hello@roselle.dev");
    await expect(view.getByRole("link", { name: "GitHub" })).toHaveAttribute(
      "href",
      "https://github.com/roselletabuena"
    );
    await expect(view).not.toContainText(/placeholder|mock|lorem|\bTBD\b/i);
    await expect(page.getByTestId("sidebar-nav-profile")).toHaveAttribute("aria-current", "page");
    await expect(page.getByTestId("chat-composer-input")).toHaveCount(0);
  });

  test("Chat restores the conversation and unsent draft by keyboard", async ({ page }) => {
    await page.route("**/api/chat", (route) =>
      route.fulfill({
        status: 200,
        contentType: "text/event-stream",
        body: `data: {"type":"text_delta","delta":"Earlier reply."}\n\ndata: {"type":"done"}\n\n`,
      })
    );
    await page.goto("/");
    const composer = page.getByTestId("chat-composer-input");
    await composer.fill("Earlier question");
    await composer.press("Enter");
    await expect(page.getByTestId("chat-messages")).toContainText("Earlier reply.");
    await composer.fill("Half typed");

    const profileEntry = page.getByTestId("sidebar-nav-profile");
    await profileEntry.focus();
    await profileEntry.press("Enter");
    await expect(page.getByTestId("profile-resume-view")).toBeVisible();

    await page.getByTestId("sidebar-nav-chat").press("Enter");
    await expect(page.getByTestId("chat-messages")).toContainText("Earlier reply.");
    await expect(composer).toHaveValue("Half typed");

    // Reopening the recent chat that is already loaded also leaves the profile.
    await openProfile(page);
    await page
      .getByTestId("desktop-sidebar")
      .getByRole("button", { name: "Earlier question" })
      .click();
    await expect(page.getByTestId("chat-messages")).toBeVisible();
  });

  test("the collapsed sidebar still offers the profile", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Collapse sidebar" }).click();
    await openProfile(page);
    await expect(page.getByTestId("profile-resume-view")).toBeVisible();
  });

  test("SC-005: the mobile drawer closes and the view fits 375px", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/");
    await page.getByRole("button", { name: "Open navigation menu" }).click();
    const drawer = page.getByRole("dialog", { name: "Navigation menu" });
    await drawer.getByRole("button", { name: "Profile & Resume" }).click();

    await expect(drawer).toHaveCount(0);
    await expect(page.getByTestId("profile-resume-view")).toBeVisible();
    expect(await hasHorizontalOverflow(page)).toBe(false);
  });
});

test.describe("Profile & Resume copy email (GL-66)", () => {
  test("TC-1.5a-02: copies the address and confirms briefly", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.clock.install();
    await page.goto("/");
    await openProfile(page);

    const button = page.getByTestId("copy-email-button");
    await expect(button).toHaveText("Copy email");
    await button.click();
    await expect(button).toHaveText("Copied email");
    await expect(page.getByRole("status")).toHaveText("Copied email");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("hello@roselle.dev");

    // A second click restarts the two seconds.
    await page.clock.fastForward(1500);
    await button.click();
    await page.clock.fastForward(1500);
    await expect(button).toHaveText("Copied email");
    await page.clock.fastForward(600);
    await expect(button).toHaveText("Copy email");
  });

  test("a refused copy never claims success", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: () => Promise.reject(new Error("denied")) },
      });
    });
    await page.goto("/");
    await openProfile(page);

    const button = page.getByTestId("copy-email-button");
    await button.click();
    await expect(button).toHaveText("Copy failed");
    await expect(page.getByTestId("profile-resume-view")).toContainText("hello@roselle.dev");
  });

  test("leaving the view while confirming raises no error", async ({ page, context }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.clock.install();
    await page.goto("/");
    await openProfile(page);
    await page.getByTestId("copy-email-button").click();
    await page.getByTestId("sidebar-nav-chat").click();
    await page.clock.fastForward(2500);
    await expect(page.getByTestId("chat-composer-input")).toBeVisible();
    expect(errors).toEqual([]);
  });
});

const CAREER_PROMPT =
  "Give me a quick summary of Roselle's engineering background and biggest impacts.";

interface ChatRequest {
  message: string;
  persona: string;
  history: unknown[];
}

const sse = (delta: string) =>
  `data: ${JSON.stringify({ type: "text_delta", delta })}\n\ndata: {"type":"done"}\n\n`;

/** Records every chat request and answers each with its own numbered reply. */
async function mockChat(page: Page) {
  const requests: ChatRequest[] = [];
  await page.route("**/api/chat", async (route) => {
    requests.push(route.request().postDataJSON() as ChatRequest);
    await route.fulfill({
      status: 200,
      contentType: "text/event-stream",
      body: sse(`Reply ${requests.length}.`),
    });
  });
  return requests;
}

const askAi = (page: Page) => page.getByRole("button", { name: "Ask AI about my experience" });

async function send(page: Page, message: string) {
  await page.getByTestId("chat-composer-input").fill(message);
  await page.getByTestId("chat-composer-send").click();
}

test.describe("Profile & Resume ask AI (GL-66)", () => {
  test("TC-1.5a-03: starts a new thread with the career question", async ({ page }) => {
    const requests = await mockChat(page);
    await page.goto("/");
    await send(page, "Earlier question");
    const messages = page.getByTestId("chat-messages");
    await expect(messages).toContainText("Reply 1.");
    await page.getByTestId("sidebar-lens-developer").click();
    await page.getByTestId("chat-composer-input").fill("Half typed");

    await openProfile(page);
    await askAi(page).dblclick();

    await expect(messages).toContainText("Reply 2.");
    await expect(messages).toContainText(CAREER_PROMPT);
    await expect(messages).not.toContainText("Earlier question");
    await expect(page.getByTestId("sidebar-nav-chat")).toHaveAttribute("aria-current", "page");
    await expect(page.getByTestId("chat-composer-input")).toHaveValue("Half typed");
    expect(requests).toHaveLength(2);
    expect(requests[1]).toEqual({ message: CAREER_PROMPT, persona: "developer", history: [] });

    // The earlier conversation is still there, unchanged.
    await page
      .getByTestId("desktop-sidebar")
      .getByRole("button", { name: "Earlier question" })
      .click();
    await expect(messages).toContainText("Reply 1.");
    await expect(messages).not.toContainText(CAREER_PROMPT);
  });

  test("stops a reply that is still arriving", async ({ page }) => {
    let calls = 0;
    await page.route("**/api/chat", async (route) => {
      calls += 1;
      // The first request never answers, so it is in flight when Ask AI is selected.
      if (calls > 1) {
        await route.fulfill({
          status: 200,
          contentType: "text/event-stream",
          body: sse("Career."),
        });
      }
    });
    await page.goto("/");
    await send(page, "Slow question");
    await expect(page.getByTestId("chat-composer-stop")).toBeVisible();

    await openProfile(page);
    await askAi(page).click();

    const messages = page.getByTestId("chat-messages");
    await expect(messages).toContainText("Career.");
    await expect(messages).not.toContainText("Slow question");
    await expect(page.getByTestId("chat-composer-stop")).toHaveCount(0);
  });

  test("a failed career question shows the chat error", async ({ page }) => {
    await page.route("**/api/chat", (route) => route.fulfill({ status: 503 }));
    await page.goto("/");
    await openProfile(page);
    await askAi(page).click();
    await expect(page.getByTestId("chat-turn-error")).toContainText("503");
  });
});
