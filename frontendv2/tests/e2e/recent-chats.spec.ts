import { expect, test } from "@playwright/test";

function buildSseBody(chunks: string[]): string {
  const frames = chunks.map(
    (delta) => `data: ${JSON.stringify({ type: "text_delta", delta })}\n\n`
  );
  frames.push(`data: ${JSON.stringify({ type: "done" })}\n\n`);
  return frames.join("");
}

test.describe("Persist and Restore Recent Chats in localStorage (GL-63)", () => {
  test("TC-1.3a-01 (AC1 + Clarifications Q1/Q2/Q3): completed turn persists, reload opens fresh empty canvas, clicking thread restores full messages and saved persona", async ({
    page,
  }) => {
    const capturedRequests: Array<{
      message: string;
      persona: string;
      history: Array<{ role: string; content: string }>;
    }> = [];

    await page.route("**/api/chat", async (route) => {
      const body = route.request().postDataJSON() as {
        message: string;
        persona: string;
        history: Array<{ role: string; content: string }>;
      };
      capturedRequests.push(body);
      await route.fulfill({
        status: 200,
        contentType: "text/event-stream",
        body: buildSseBody(["Roselle architected ", `serverless systems (${body.persona}).`]),
      });
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    const sidebar = page.getByTestId("desktop-sidebar");
    await expect(sidebar.getByTestId("recent-chats-section")).toBeVisible();
    await expect(sidebar.getByTestId("recent-chats-empty")).toBeVisible();

    await page.getByTestId("sidebar-lens-developer").click();

    // Complete 1 chat turn
    await page.getByTestId("chat-composer-input").fill("What AWS systems has Roselle built?");
    await page.getByTestId("chat-composer-send").click();

    const chatMessages = page.getByTestId("chat-messages");
    await expect(chatMessages).toContainText("What AWS systems has Roselle built?");
    await expect(chatMessages).toContainText("Roselle architected serverless systems");

    // Thread immediately appears in Recent chats
    const recentList = sidebar.getByTestId("recent-chats-list");
    await expect(recentList).toBeVisible();
    const threadButton = recentList.getByRole("button", {
      name: /What AWS systems has Roselle built\?/i,
    });
    await expect(threadButton).toBeVisible();
    await expect(threadButton).toHaveAttribute("aria-current", "true");

    // Reload page -> Clarification Q3: opens on fresh empty chat canvas while listing saved thread
    await page.reload();

    await expect(page.getByTestId("chat-messages")).toHaveCount(0);
    const reloadedList = page.getByTestId("desktop-sidebar").getByTestId("recent-chats-list");
    const reloadedButton = reloadedList.getByRole("button", {
      name: /What AWS systems has Roselle built\?/i,
    });
    await expect(reloadedButton).toBeVisible();
    await expect(reloadedButton).not.toHaveAttribute("aria-current", "true");

    // Click saved thread -> restores full messages and saved exploration lens (Clarification Q1)
    await reloadedButton.click();
    await expect(reloadedButton).toHaveAttribute("aria-current", "true");
    await expect(page.getByTestId("chat-messages")).toContainText(
      "What AWS systems has Roselle built?"
    );
    await expect(page.getByTestId("chat-messages")).toContainText(
      "Roselle architected serverless systems (developer)."
    );

    // Follow-up question updates restored thread in-place (not duplicated) and sends restored persona
    await page.getByTestId("chat-composer-input").fill("How were they tested?");
    await page.getByTestId("chat-composer-send").click();

    await expect(page.getByTestId("chat-messages")).toContainText("How were they tested?");
    await expect(reloadedList.locator("button")).toHaveCount(1);
    expect(capturedRequests[capturedRequests.length - 1]?.persona).toBe("developer");
  });

  test("FR-002 (Clarification Q2): failed zero-reply turn is not persisted to Recent chats", async ({
    page,
  }) => {
    await page.route("**/api/chat", async (route) => {
      await route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ detail: "Internal server error" }),
      });
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    await page.getByTestId("chat-composer-input").fill("Trigger server error");
    await page.getByTestId("chat-composer-send").click();

    await expect(page.getByTestId("chat-turn-error")).toBeVisible();
    await expect(
      page.getByTestId("desktop-sidebar").getByTestId("recent-chats-empty")
    ).toBeVisible();

    await page.reload();
    await expect(
      page.getByTestId("desktop-sidebar").getByTestId("recent-chats-empty")
    ).toBeVisible();
  });

  test("FR-008: selecting a saved thread in the mobile drawer restores the conversation and closes the drawer", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem(
        "roselle-chat-store",
        JSON.stringify({
          version: 1,
          threads: [
            {
              id: "thread-mobile-1",
              title: "Mobile portfolio walkthrough",
              persona: "client",
              createdAt: 1700000000000,
              updatedAt: 1700000005000,
              messages: [
                {
                  id: "m1",
                  role: "user",
                  content: "Mobile portfolio walkthrough",
                  createdAt: 1700000000000,
                },
                {
                  id: "m2",
                  role: "assistant",
                  content: "Here is the product delivery overview.",
                  createdAt: 1700000005000,
                },
              ],
            },
          ],
        })
      );
    });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");

    await page.getByRole("button", { name: "Open navigation menu" }).click();
    const drawer = page.locator("#mobile-nav-drawer");
    await expect(drawer).toBeVisible();

    await drawer.getByTestId("recent-chat-item-thread-mobile-1").click();
    await expect(drawer).toBeHidden();
    await expect(page.getByTestId("chat-messages")).toContainText(
      "Here is the product delivery overview."
    );
  });

  test("TC-1.3a-04 (AC4): restoring a 12-message thread and sending a 13th question sends at most the trailing 8 messages in POST /api/chat history while keeping all messages visible", async ({
    page,
  }) => {
    const twelveMessages = Array.from({ length: 12 }, (_, idx) => ({
      id: `seed-${idx + 1}`,
      role: idx % 2 === 0 ? "user" : "assistant",
      content: `Historical turn #${idx + 1}`,
      createdAt: 1700000000000 + idx * 1000,
    }));

    await page.addInitScript((seeded) => {
      window.localStorage.setItem(
        "roselle-chat-store",
        JSON.stringify({
          version: 1,
          threads: [
            {
              id: "thread-12-msgs",
              title: "Historical turn #1",
              persona: "developer",
              createdAt: 1700000000000,
              updatedAt: 1700000012000,
              messages: seeded,
            },
          ],
        })
      );
    }, twelveMessages);

    const capturedPayloads: Array<{
      message: string;
      persona: string;
      history: Array<{ role: string; content: string }>;
    }> = [];

    await page.route("**/api/chat", async (route) => {
      const body = route.request().postDataJSON() as {
        message: string;
        persona: string;
        history: Array<{ role: string; content: string }>;
      };
      capturedPayloads.push(body);
      await route.fulfill({
        status: 200,
        contentType: "text/event-stream",
        body: buildSseBody(["Reply to 13th message."]),
      });
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    await page
      .getByTestId("desktop-sidebar")
      .getByTestId("recent-chat-item-thread-12-msgs")
      .click();

    await expect(page.getByTestId("chat-messages")).toContainText("Historical turn #1");
    await expect(page.getByTestId("chat-messages")).toContainText("Historical turn #12");

    await page.getByTestId("chat-composer-input").fill("Question #13");
    await page.getByTestId("chat-composer-send").click();

    await expect(page.getByTestId("chat-messages")).toContainText("Reply to 13th message.");
    // Full transcript remains visible in UI (including turn #1!)
    await expect(page.getByTestId("chat-messages")).toContainText("Historical turn #1");

    expect(capturedPayloads.length).toBe(1);
    const capturedPayload = capturedPayloads[0];
    expect(capturedPayload?.history.length).toBe(8);
    expect(capturedPayload?.history[0]?.content).toBe("Historical turn #5");
    expect(capturedPayload?.history[7]?.content).toBe("Historical turn #12");
  });

  test("TC-1.3a-02 (AC2): corrupted JSON ('{bad') and unsupported version ({version: 99}) recover cleanly with 0 threads, zero uncaught errors, and allow subsequent saves", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });

    await page.route("**/api/chat", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "text/event-stream",
        body: buildSseBody(["Recovered cleanly."]),
      });
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    // Case 1: Malformed JSON "{bad"
    await page.evaluate(() => {
      window.localStorage.setItem("roselle-chat-store", "{bad");
    });
    await page.reload();
    await expect(
      page.getByTestId("desktop-sidebar").getByTestId("recent-chats-empty")
    ).toBeVisible();

    // Case 2: Unsupported version {"version": 99}
    await page.evaluate(() => {
      window.localStorage.setItem("roselle-chat-store", JSON.stringify({ version: 99 }));
    });
    await page.reload();
    await expect(
      page.getByTestId("desktop-sidebar").getByTestId("recent-chats-empty")
    ).toBeVisible();

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);

    // Next completed turn overwrites corrupted storage cleanly
    await page.getByTestId("chat-composer-input").fill("Fresh turn after corruption");
    await page.getByTestId("chat-composer-send").click();
    await expect(page.getByTestId("chat-messages")).toContainText("Recovered cleanly.");

    await page.reload();
    await expect(
      page
        .getByTestId("desktop-sidebar")
        .getByTestId("recent-chats-list")
        .getByRole("button", { name: /Fresh turn after corruption/i })
    ).toBeVisible();
  });

  test("FR-012 & T019: collapsed 60px rail hides Recent chats cleanly without overflow, and saved thread buttons support keyboard focus & activation in Light and Dark themes", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem(
        "roselle-chat-store",
        JSON.stringify({
          version: 1,
          threads: [
            {
              id: "thread-kbd-1",
              title: "Keyboard accessible conversation",
              persona: "recruiter",
              createdAt: 1700000000000,
              updatedAt: 1700000005000,
              messages: [
                {
                  id: "k1",
                  role: "user",
                  content: "Keyboard accessible conversation",
                  createdAt: 1700000000000,
                },
                {
                  id: "k2",
                  role: "assistant",
                  content: "Restored via Enter key.",
                  createdAt: 1700000005000,
                },
              ],
            },
          ],
        })
      );
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    const sidebar = page.getByTestId("desktop-sidebar");
    const itemBtn = sidebar.getByTestId("recent-chat-item-thread-kbd-1");
    await expect(itemBtn).toBeVisible();

    // Tabs: Collapse sidebar, Chat, Profile & Resume, then the recent chat item (focus ring + Enter)
    await page.locator("body").focus();
    for (let i = 0; i < 4; i += 1) {
      await page.keyboard.press("Tab");
    }
    await expect(itemBtn).toBeFocused();

    const lightFocusRing = await itemBtn.evaluate((el) => {
      const style = getComputedStyle(el);
      return (
        (style.outlineStyle !== "none" && style.outlineWidth !== "0px") ||
        style.boxShadow !== "none"
      );
    });
    expect(lightFocusRing).toBe(true);

    await page.keyboard.press("Enter");
    await expect(itemBtn).toHaveAttribute("aria-current", "true");
    await expect(page.getByTestId("chat-messages")).toContainText("Restored via Enter key.");

    // Switch to Dark mode and verify keyboard (:focus-visible) focus ring remains visible
    await sidebar.getByRole("button", { name: "Switch to dark mode" }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    // Back past the three sidebar lens buttons to the saved thread
    for (let i = 0; i < 4; i += 1) {
      await page.keyboard.press("Shift+Tab");
    }
    await expect(itemBtn).toBeFocused();
    const darkFocusRing = await itemBtn.evaluate((el) => {
      const style = getComputedStyle(el);
      return (
        (style.outlineStyle !== "none" && style.outlineWidth !== "0px") ||
        style.boxShadow !== "none"
      );
    });
    expect(darkFocusRing).toBe(true);

    // Collapse to 60px icon rail -> Recent chats hides without horizontal overflow, then reappears on expand
    await page.getByRole("button", { name: "Collapse sidebar" }).click();
    await expect(sidebar).toHaveAttribute("data-state", "collapsed");
    await expect(sidebar.getByTestId("recent-chats-section")).toHaveCount(0);
    const noOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth
    );
    expect(noOverflow).toBe(true);

    await page.getByRole("button", { name: "Expand sidebar" }).click();
    await expect(sidebar.getByTestId("recent-chat-item-thread-kbd-1")).toBeVisible();
  });
});

const SAVED = {
  version: 1,
  threads: [
    {
      id: "thread_saved",
      title: "Saved question",
      persona: "recruiter",
      createdAt: 1,
      updatedAt: 2,
      messages: [
        { id: "u1", role: "user", content: "Saved question", createdAt: 1 },
        { id: "a1", role: "assistant", content: "Saved answer", createdAt: 2 },
      ],
    },
  ],
};

for (const partial of ["", "Half an ans"]) {
  test(`FR-002/FR-008: opening a saved thread mid-stream (partial="${partial}") keeps it intact`, async ({
    page,
  }) => {
    await page.addInitScript(
      ({ saved, delta }) => {
        localStorage.setItem("roselle-chat-store", JSON.stringify(saved));
        window.fetch = async (_input, init) =>
          new Response(
            new ReadableStream({
              start(controller) {
                if (delta) {
                  const frame = `data: ${JSON.stringify({ type: "text_delta", delta })}\n\n`;
                  controller.enqueue(new TextEncoder().encode(frame));
                }
                init?.signal?.addEventListener("abort", () =>
                  controller.error(new DOMException("Aborted", "AbortError"))
                );
              },
            })
          );
      },
      { saved: SAVED, delta: partial }
    );
    await page.goto("/");

    const sidebar = page.getByTestId("desktop-sidebar");
    await expect(sidebar.getByTestId("recent-chat-item-thread_saved")).toBeVisible();
    await page.getByTestId("chat-composer-input").fill("In-flight question");
    await page.getByTestId("chat-composer-send").click();
    await expect(page.getByTestId("chat-composer-stop")).toBeVisible();
    if (partial) await expect(page.getByTestId("chat-messages")).toContainText(partial);

    await sidebar.getByTestId("recent-chat-item-thread_saved").click();
    await expect(page.getByTestId("chat-composer-send")).toBeVisible();

    await expect(page.getByTestId("chat-messages")).toContainText("Saved answer");
    await expect(page.getByTestId("chat-messages")).not.toContainText("In-flight question");
    await expect(sidebar.getByTestId("recent-chat-item-thread_saved")).toHaveAttribute(
      "aria-current",
      "true"
    );

    // A stopped non-empty partial reply is still saved, as its own thread.
    const items = sidebar.getByTestId("recent-chats-list").getByRole("button");
    await expect(items).toHaveCount(partial ? 2 : 1);
  });
}
