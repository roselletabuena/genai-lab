import { expect, test } from "@playwright/test";

test.describe("Projects (GL-72)", () => {
  test("filters the cards by category", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId("desktop-sidebar").getByRole("button", { name: "Projects" }).click();
    const view = page.getByTestId("projects-view");
    await expect(view.locator("[data-testid^=project-card-]")).toHaveCount(4);
    await view.getByTestId("project-filter-Search").click();
    await expect(view.locator("[data-testid^=project-card-]")).toHaveCount(1);
    await view.getByTestId("project-filter-all").click();
    await expect(view.locator("[data-testid^=project-card-]")).toHaveCount(4);
  });

  test("TC-1.5b-02: Walk through in Chat starts a new thread and streams", async ({ page }) => {
    let sent = "";
    await page.route("**/api/chat", (route) => {
      sent = route.request().postData() ?? "";
      return route.fulfill({
        status: 200,
        contentType: "text/event-stream",
        body: `data: {"type":"text_delta","delta":"Search architecture."}\n\ndata: {"type":"done"}\n\n`,
      });
    });
    await page.goto("/");
    await page.getByTestId("desktop-sidebar").getByRole("button", { name: "Projects" }).click();
    await page.getByTestId("project-walkthrough-proj-enterprise-search").click();
    await expect(page.getByTestId("chat-messages")).toContainText("Search architecture.");
    await expect(page.getByTestId("chat-messages")).toContainText(
      "Walk me through the architecture of Enterprise Hybrid Search & RAG Platform"
    );
    expect(sent).toContain("Walk me through the architecture of Enterprise Hybrid Search");
  });
});
