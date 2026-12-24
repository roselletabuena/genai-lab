import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  parseCareerBlock,
  parseCareerBlocks,
} from "../../src/features/portfolio-chat/adaptive-blocks";
import { AdaptiveBlockRegistry } from "../../src/features/portfolio-chat/components/blocks/adaptive-block-registry";
import {
  architectureBlock,
  codeBlock,
  projectCardsBlock,
  tradeoffBlock,
} from "../fixtures/technical-blocks";

function render(...raw: unknown[]) {
  const blocks = parseCareerBlocks(raw);
  return renderToStaticMarkup(createElement(AdaptiveBlockRegistry, { blocks }));
}

describe("technical blocks render (GL-71)", () => {
  it("renders project cards with stack and an https GitHub link (TC-1.4b-01)", () => {
    const html = render(projectCardsBlock);
    assert.ok(html.includes("Enterprise Search"));
    assert.ok(html.includes("OpenSearch"));
    assert.ok(html.includes('href="https://github.com/example/enterprise-search"'));
    assert.ok(html.includes('target="_blank"'));
    assert.ok(html.includes('rel="noopener noreferrer"'));
  });

  it("creates no anchor for a javascript: githubUrl (TC-1.4b-04)", () => {
    const [, unsafe] = projectCardsBlock.projects;
    const html = render({ ...projectCardsBlock, projects: [unsafe] });
    assert.ok(html.includes("Agent Lab"));
    assert.ok(!html.includes("<a "));
    assert.ok(!html.includes("javascript:"));
  });

  it("renders nodes in order with arrows and numbered steps", () => {
    const html = render(architectureBlock);
    const order = ["Web App", "API Gateway", "Lambda", "Bedrock", "OpenSearch"].map((l) =>
      html.indexOf(l)
    );
    assert.deepEqual(
      [...order].sort((a, b) => a - b),
      order
    );
    assert.ok(order[0]! >= 0);
    assert.ok(html.includes("Query received"));
    assert.ok(html.includes("Lambda scales per request"));
    assert.ok(html.includes("<ol"));
  });

  it("hides the steps section when there are no flow steps", () => {
    const block = parseCareerBlock(architectureBlock);
    assert.ok(block && block.type === "architecture_diagram");
    const html = renderToStaticMarkup(
      createElement(AdaptiveBlockRegistry, { blocks: [{ ...block, flowSteps: [] }] })
    );
    assert.ok(!html.includes("<ol"));
    assert.ok(html.includes("Web App"));
  });

  it("renders the trade-off table with its four labelled columns (TC-1.4b-02)", () => {
    const html = render(tradeoffBlock);
    for (const header of ["Dimension", "Lambda", "ECS Fargate", "Rationale"]) {
      assert.ok(html.includes(`>${header}</th>`), header);
    }
    assert.ok(html.includes("overflow-x-auto"));
    assert.ok(html.includes("Small team, spiky traffic."));
  });

  it("renders code as escaped plain text with a Copy button (TC-1.4b-03)", () => {
    const html = render(codeBlock);
    assert.ok(html.includes("retry.ts"));
    assert.ok(html.includes("&lt;b&gt;"));
    assert.ok(!html.includes("<b>"));
    assert.ok(html.includes(">Copy<") || html.includes("Copy</button>"));
  });
});
