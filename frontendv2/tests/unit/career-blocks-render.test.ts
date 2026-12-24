import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { parseCareerBlocks } from "../../src/features/portfolio-chat/adaptive-blocks";
import { AdaptiveBlockRegistry } from "../../src/features/portfolio-chat/components/blocks/adaptive-block-registry";
import { metricsBlock, skillsBlock, timelineBlock } from "../fixtures/career-blocks";

describe("AdaptiveBlockRegistry (GL-65)", () => {
  it("renders each career block in arrival order (TC-1.4a-01)", () => {
    const blocks = parseCareerBlocks([skillsBlock, metricsBlock, timelineBlock]);
    const html = renderToStaticMarkup(createElement(AdaptiveBlockRegistry, { blocks }));

    assert.ok(html.includes("SAA-C03"));
    assert.ok(html.includes("-42%"));
    assert.ok(html.includes("Senior Software Engineer"));
    assert.ok(html.indexOf("SAA-C03") < html.indexOf("-42%"));
  });

  it("renders nothing without blocks", () => {
    assert.equal(renderToStaticMarkup(createElement(AdaptiveBlockRegistry, { blocks: [] })), "");
  });
});
