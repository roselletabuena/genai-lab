import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SafeProse } from "../../src/features/portfolio-chat/components/safe-prose";

const render = (content: string) => renderToStaticMarkup(createElement(SafeProse, { content }));

describe("SafeProse (GL-65)", () => {
  it("shows markup as escaped text (TC-1.4a-04)", () => {
    const html = render("<script>alert(1)</script> **<img src=x onerror=alert(1)>**");
    assert.ok(!html.includes("<script"));
    assert.ok(!html.includes("<img"));
    assert.ok(html.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));
  });

  it("renders paragraphs, bold and inline code, leaving unclosed markers literal", () => {
    const html = render("A **bold** and `code`.\n\nSecond **open");
    assert.equal(html.match(/<p/g)?.length, 2);
    assert.match(html, /<strong[^>]*>bold<\/strong>/);
    assert.match(html, /<code[^>]*>code<\/code>/);
    assert.ok(html.includes("**open"));
  });
});
