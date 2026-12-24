import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { LimitNotice } from "../../src/features/portfolio-chat/components/limit-notice";

const render = (kind: "rate_limited" | "daily_cap") =>
  renderToStaticMarkup(
    createElement(LimitNotice, { kind, onOpenProfile: () => {}, onOpenProjects: () => {} })
  );

describe("LimitNotice (GL-68)", () => {
  it("TC-1.6aFE-01: rate limit notice is plain English and names both views", () => {
    const html = render("rate_limited");
    assert.match(html, /data-testid="limit-notice"/);
    assert.match(html, /Profile &amp; Resume/);
    assert.match(html, /Projects/);
    assert.doesNotMatch(html, /come back tomorrow/i);
  });

  it("daily cap notice says to come back tomorrow", () => {
    assert.match(render("daily_cap"), /come back tomorrow/i);
  });

  it("offers buttons that open Profile & Resume and Projects", () => {
    const html = render("rate_limited");
    assert.match(html, /<button[^>]*data-testid="limit-notice-profile"/);
    assert.match(html, /<button[^>]*data-testid="limit-notice-projects"/);
  });
});
