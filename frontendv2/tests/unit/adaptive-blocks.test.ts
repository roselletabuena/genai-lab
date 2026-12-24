import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  appendBlock,
  parseCareerBlock,
  parseCareerBlocks,
  toSafeHttpsUrl,
} from "../../src/features/portfolio-chat/adaptive-blocks";
import { metricsBlock, skillsBlock, timelineBlock } from "../fixtures/career-blocks";
import {
  architectureBlock,
  codeBlock,
  projectCardsBlock,
  tradeoffBlock,
} from "../fixtures/technical-blocks";

describe("career block registry (GL-65)", () => {
  it("accepts the three career blocks", () => {
    for (const block of [metricsBlock, timelineBlock, skillsBlock]) {
      assert.deepEqual(parseCareerBlock(block), block);
    }
  });

  it("rejects unknown kinds and incomplete technical blocks (TC-1.4a-03)", () => {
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

describe("technical block registry (GL-71)", () => {
  it("accepts the four technical blocks with camelCase wire names", () => {
    for (const block of [projectCardsBlock, architectureBlock, tradeoffBlock, codeBlock]) {
      assert.deepEqual(parseCareerBlock(block), block);
    }
  });

  it("rejects snake_case, extra, empty and out-of-range fields", () => {
    const { flowSteps, ...rest } = architectureBlock;
    assert.equal(parseCareerBlock({ ...rest, flow_steps: flowSteps }), null);
    assert.equal(parseCareerBlock({ ...architectureBlock, flowSteps: [] }), null);
    assert.equal(parseCareerBlock({ ...tradeoffBlock, chosenHeader: "" }), null);
    assert.equal(parseCareerBlock({ ...codeBlock, html: "<b>" }), null);
    const [first] = projectCardsBlock.projects;
    assert.equal(
      parseCareerBlock({ ...projectCardsBlock, projects: [{ ...first, category: "Other" }] }),
      null
    );
    assert.equal(
      parseCareerBlock({
        ...architectureBlock,
        nodes: [{ ...architectureBlock.nodes[0], layer: "mars" }],
      }),
      null
    );
  });

  it("restores technical blocks from persisted data and drops bad ones", () => {
    const parsed = parseCareerBlocks([codeBlock, { ...tradeoffBlock, rows: [] }, tradeoffBlock]);
    assert.deepEqual(
      parsed.map((block) => block.type),
      ["code_snippet", "tradeoff_matrix"]
    );
  });
});

describe("toSafeHttpsUrl (GL-71)", () => {
  it("returns only https URLs", () => {
    assert.equal(toSafeHttpsUrl("https://github.com/a/b"), "https://github.com/a/b");
    assert.equal(toSafeHttpsUrl("javascript:alert(1)"), undefined);
    assert.equal(toSafeHttpsUrl("http://github.com/a/b"), undefined);
    assert.equal(toSafeHttpsUrl("data:text/html,x"), undefined);
    assert.equal(toSafeHttpsUrl("//github.com/a"), undefined);
    assert.equal(toSafeHttpsUrl("not a url"), undefined);
    assert.equal(toSafeHttpsUrl(undefined), undefined);
    assert.equal(toSafeHttpsUrl(42), undefined);
  });
});
