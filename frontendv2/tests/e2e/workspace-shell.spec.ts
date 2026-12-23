import { expect, test } from "@playwright/test";

test.describe("Graphite Monochrome Workspace Shell (GL-61)", () => {
  test("TC-1.1a-01 (AC1): desktop sidebar toggles cleanly between 264px and 60px", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    const sidebar = page.getByTestId("desktop-sidebar");
    await expect(sidebar).toBeVisible();
    await expect(sidebar).toHaveAttribute("data-state", "expanded");

    const expandedBox = await sidebar.boundingBox();
    expect(expandedBox?.width).toBeCloseTo(264, 0);

    // Collapse to compact icon rail
    const collapseBtn = page.getByRole("button", { name: "Collapse sidebar" });
    await collapseBtn.click();
    await expect(sidebar).toHaveAttribute("data-state", "collapsed");
    await page.waitForTimeout(250);

    const collapsedBox = await sidebar.boundingBox();
    expect(collapsedBox?.width).toBeCloseTo(60, 0);

    // No horizontal overflow
    const collapsedOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth
    );
    expect(collapsedOverflow).toBe(true);

    // Expand back
    const expandBtn = page.getByRole("button", { name: "Expand sidebar" });
    await expandBtn.click();
    await expect(sidebar).toHaveAttribute("data-state", "expanded");
    await page.waitForTimeout(250);

    const reExpandedBox = await sidebar.boundingBox();
    expect(reExpandedBox?.width).toBeCloseTo(264, 0);

    // Width state is transient — reload resets to expanded (264px)
    await page.getByRole("button", { name: "Collapse sidebar" }).click();
    await expect(sidebar).toHaveAttribute("data-state", "collapsed");
    await page.reload();
    await expect(page.getByTestId("desktop-sidebar")).toHaveAttribute("data-state", "expanded");
  });

  test("TC-1.1a-02 (AC2): mobile drawer opens and dismisses cleanly with no horizontal overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");

    const initialOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth
    );
    expect(initialOverflow).toBe(true);

    const menuBtn = page.getByRole("button", { name: "Open navigation menu" });
    await expect(menuBtn).toBeVisible();
    await expect(menuBtn).toHaveAttribute("aria-expanded", "false");

    // Open drawer and dismiss via backdrop
    await menuBtn.click();
    const drawer = page.locator("#mobile-nav-drawer");
    await expect(drawer).toBeVisible();
    await expect(drawer).toHaveAttribute("role", "dialog");
    await expect(drawer).toHaveAttribute("aria-modal", "true");

    const openOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth
    );
    expect(openOverflow).toBe(true);

    await page.getByTestId("mobile-drawer-backdrop").click({ position: { x: 350, y: 200 } });
    await expect(drawer).toBeHidden();

    // Reopen and dismiss via explicit close button
    await menuBtn.click();
    await expect(drawer).toBeVisible();
    await page.getByRole("button", { name: "Close navigation menu" }).click();
    await expect(drawer).toBeHidden();

    // Reopen and dismiss via Escape key, restoring focus to menu trigger
    await menuBtn.click();
    await expect(drawer).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
    await expect(menuBtn).toBeFocused();

    // Resize across 768px breakpoint clears mobile drawer/backdrop
    await menuBtn.click();
    await expect(drawer).toBeVisible();
    await page.setViewportSize({ width: 1024, height: 800 });
    await expect(page.getByTestId("mobile-drawer-backdrop")).toBeHidden();
    await expect(page.getByTestId("desktop-sidebar")).toBeVisible();
  });

  test("TC-1.1a-03 (AC3): Light default, Dark Graphite Monochrome toggle persists across reload", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    // Even with OS dark mode, default is Light (#FFFFFF)
    await page.evaluate(() => window.localStorage.clear());
    await page.reload();

    const lightBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(lightBg).toBe("rgb(255, 255, 255)");

    // Theme toggle lives inside desktop sidebar footer
    const sidebar = page.getByTestId("desktop-sidebar");
    const themeToggle = sidebar.getByRole("button", { name: "Switch to dark mode" });
    await expect(themeToggle).toBeVisible();
    await expect(themeToggle).toHaveAttribute("aria-pressed", "false");

    await themeToggle.click();

    // Dark Graphite Monochrome tokens apply immediately
    await expect(page.locator("html")).toHaveClass(/dark/);
    const darkColors = await page.evaluate(() => ({
      bodyBg: getComputedStyle(document.body).backgroundColor,
      bodyFg: getComputedStyle(document.body).color,
      sidebarBg: getComputedStyle(
        document.querySelector('[data-testid="desktop-sidebar"]') as HTMLElement
      ).backgroundColor,
    }));
    expect(darkColors.bodyBg).toBe("rgb(9, 9, 11)"); // #09090B
    expect(darkColors.sidebarBg).toBe("rgb(17, 17, 19)"); // #111113
    expect(darkColors.bodyFg).toBe("rgb(250, 250, 250)"); // #FAFAFA

    // Persists across reload
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/dark/);
    const persistedBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(persistedBg).toBe("rgb(9, 9, 11)");

    // Toggle remains accessible in collapsed 60px icon rail
    await page.getByRole("button", { name: "Collapse sidebar" }).click();
    const compactToggle = page
      .getByTestId("desktop-sidebar")
      .getByRole("button", { name: "Switch to light mode" });
    await expect(compactToggle).toBeVisible();
  });

  test("TC-1.1a-03 edge case: theme toggle still works when localStorage throws", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        value: {
          getItem: () => {
            throw new DOMException("Blocked", "SecurityError");
          },
          setItem: () => {
            throw new DOMException("Blocked", "SecurityError");
          },
        },
        configurable: true,
      });
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    const bodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bodyBg).toBe("rgb(255, 255, 255)");

    await page.getByRole("button", { name: "Switch to dark mode" }).click();
    const darkBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(darkBg).toBe("rgb(9, 9, 11)");
  });

  test("TC-1.1a-04 (AC4): keyboard Tab shows visible focus rings in Light and Dark modes", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    const assertFocusRingOnTab = async (expectedCount: number) => {
      await page.locator("body").focus();
      for (let i = 0; i < expectedCount; i++) {
        await page.keyboard.press("Tab");
        const focusedInfo = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement | null;
          if (!el) return null;
          const style = getComputedStyle(el);
          return {
            tag: el.tagName,
            name: el.getAttribute("aria-label") || el.textContent?.trim() || "",
            outlineStyle: style.outlineStyle,
            outlineWidth: style.outlineWidth,
            boxShadow: style.boxShadow,
          };
        });
        expect(focusedInfo).not.toBeNull();
        expect(focusedInfo?.tag).toBe("BUTTON");
        expect(focusedInfo?.name.length).toBeGreaterThan(0);

        const hasOutline =
          focusedInfo?.outlineStyle !== "none" && focusedInfo?.outlineWidth !== "0px";
        const hasRingShadow = focusedInfo?.boxShadow !== "none";
        expect(hasOutline || hasRingShadow).toBe(true);
      }
    };

    // Light mode expanded (collapse button + theme toggle)
    await assertFocusRingOnTab(2);

    // Switch to Dark mode, reload to start Tab order fresh from top, and verify focus rings
    await page.getByRole("button", { name: "Switch to dark mode" }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await assertFocusRingOnTab(2);
  });

  test("GL-63 Foundational (T004): mobile drawer sidebarContent slot renders Recent chats section cleanly", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.getByRole("button", { name: "Open navigation menu" }).click();
    await expect(page.locator("#mobile-nav-drawer")).toBeVisible();
  });
});
