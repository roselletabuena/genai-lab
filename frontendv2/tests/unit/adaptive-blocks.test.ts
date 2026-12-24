import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  appendBlock,
  parseCareerBlock,
  parseCareerBlocks,
} from "../../src/features/portfolio-chat/adaptive-blocks";
import { metricsBlock, skillsBlock, timelineBlock } from "../fixtures/career-blocks";

describe("career block registry (GL-65)", () => {
  it("accepts the three career blocks", () => {
    for (const block of [metricsBlock, timelineBlock, skillsBlock]) {
      assert.deepEqual(parseCareerBlock(block), block);
    }
  });

  it("rejects unknown kinds, including GL-71 technical blocks (TC-1.4a-03)", () => {
    assert.equal(parseCareerBlock({ type: "unknown_block" }), null);
    assert.equal(parseCareerBlock({ type: "code_snippet", id: "c" }), null);
    assert.equal(parseCareerBlock(null), null);
  });

  it("rejects missing, empty and unexpected fields", () => {
    assert.equal(parseCareerBlock({ type: "impact_metrics", id: "x" }), null);
    assert.equal(parseCareerBlock({ ...metricsBlock, metrics: [] }), null);
    assert.equal(parseCareerBlock({ ...metricsBlock, id: "" }), null);
    assert.equal(parseCareerBlock({ ...metricsBlock, html: "<b>" }), null);
  });

  it("keeps order and drops invalid or duplicate blocks", () => {
    const parsed = parseCareerBlocks([skillsBlock, { type: "nope" }, metricsBlock, skillsBlock]);
    assert.deepEqual(
      parsed.map((block) => block.id),
      [skillsBlock.id, metricsBlock.id]
    );
    assert.deepEqual(parseCareerBlocks("junk"), []);
    assert.equal(appendBlock(parsed, parsed[0]!), parsed);
  });
});
