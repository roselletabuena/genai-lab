import assert from "node:assert/strict";
import { describe, it } from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  Sidebar,
  type WorkspaceSidebarRenderContext,
} from "../../src/features/workspace-shell/components/sidebar";

describe("WorkspaceShell Sidebar render context contract (T004)", () => {
  it("supports plain ReactNode sidebarContent backward-compatibly", () => {
    const html = renderToStaticMarkup(
      React.createElement(Sidebar, {
        isCollapsed: false,
        onToggleCollapse: () => {},
        isMobileDrawerOpen: false,
        onCloseMobileDrawer: () => {},
        sidebarContent: React.createElement("div", { "data-testid": "plain-node" }, "Plain slot"),
      })
    );
    assert.ok(html.includes('data-testid="plain-node"'));
    assert.ok(html.includes("Plain slot"));
  });

  it("invokes sidebarContent render callback with { isCollapsed, closeMobileDrawer } in desktop and mobile slots", () => {
    const contexts: WorkspaceSidebarRenderContext[] = [];
    let closedCount = 0;

    const html = renderToStaticMarkup(
      React.createElement(Sidebar, {
        isCollapsed: false,
        onToggleCollapse: () => {},
        isMobileDrawerOpen: true,
        onCloseMobileDrawer: () => {
          closedCount += 1;
        },
        sidebarContent: (ctx: WorkspaceSidebarRenderContext) => {
          contexts.push(ctx);
          ctx.closeMobileDrawer();
          return React.createElement(
            "div",
            { "data-testid": "ctx-slot" },
            ctx.isCollapsed ? "collapsed" : "expanded"
          );
        },
      })
    );

    assert.equal(contexts.length, 2); // desktop nav + mobile drawer nav
    assert.equal(contexts[0]?.isCollapsed, false);
    assert.equal(typeof contexts[0]?.closeMobileDrawer, "function");
    assert.equal(closedCount, 2);
    assert.ok(html.includes('data-testid="ctx-slot"'));
  });
});
