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
