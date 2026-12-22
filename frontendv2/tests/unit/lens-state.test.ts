import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DEFAULT_PERSONA,
  LENS_CONFIG,
  getLensById,
} from "../../src/features/portfolio-chat/lens-config";
import {
  createInitialLensState,
  parsePersonaId,
  resetCanvasToLensCards,
  selectLensFromSidebar,
  selectLensInline,
} from "../../src/features/portfolio-chat/lens-state";

describe("lens-config invariants", () => {
  it("defines DEFAULT_PERSONA as recruiter (Clarification Q3)", () => {
    assert.equal(DEFAULT_PERSONA, "recruiter");
  });

  it("defines exactly 3 lenses in canonical order with exact label mappings", () => {
    assert.equal(LENS_CONFIG.length, 3);
    assert.deepEqual(
      LENS_CONFIG.map((lens) => ({
        id: lens.id,
        canvasLabel: lens.canvasLabel,
        sidebarLabel: lens.sidebarLabel,
      })),
      [
        { id: "recruiter", canvasLabel: "Recruiter", sidebarLabel: "Recruiter" },
        { id: "developer", canvasLabel: "Developer", sidebarLabel: "Developer" },
        { id: "client", canvasLabel: "Founder / Client", sidebarLabel: "Client" },
      ]
    );
  });

  it("defines exactly 4 valid prompts per lens (12 total, 1..1000 chars each)", () => {
    const ids = new Set<string>();
    for (const lens of LENS_CONFIG) {
      assert.equal(lens.prompts.length, 4, `${lens.id} must have 4 prompts`);
      for (const item of lens.prompts) {
        assert.ok(item.id.length > 0, "prompt id must be non-empty");
        assert.ok(!ids.has(item.id), `duplicate prompt id: ${item.id}`);
        ids.add(item.id);
        assert.ok(item.prompt.trim().length > 0, "prompt must be non-empty");
        assert.ok(item.prompt.length <= 1000, "prompt must be <= 1000 chars");
      }
    }
    assert.equal(ids.size, 12);
  });

  it("looks up lenses by id", () => {
    assert.equal(getLensById("client").canvasLabel, "Founder / Client");
    assert.equal(getLensById("developer").sidebarLabel, "Developer");
  });
});

describe("lens-state pure transitions", () => {
  it("creates initial session-only state at selecting-lens with recruiter default (Q2, Q3)", () => {
    assert.deepEqual(createInitialLensState(), {
      activeLens: "recruiter",
      canvasStep: "selecting-lens",
    });
  });

  it("selectLensInline sets activeLens and advances to viewing-prompts", () => {
    const initial = createInitialLensState();
    const next = selectLensInline(initial, "client");
    assert.deepEqual(next, {
      activeLens: "client",
      canvasStep: "viewing-prompts",
    });
  });

  it("selectLensFromSidebar advances immediately to viewing-prompts (Clarification Q1)", () => {
    const initial = createInitialLensState();
    const next = selectLensFromSidebar(initial, "developer");
    assert.deepEqual(next, {
      activeLens: "developer",
      canvasStep: "viewing-prompts",
    });
  });

  it("resetCanvasToLensCards returns to selecting-lens while keeping activeLens (TC-1.2FE-05)", () => {
    const viewing = selectLensInline(createInitialLensState(), "client");
    const reset = resetCanvasToLensCards(viewing);
    assert.deepEqual(reset, {
      activeLens: "client",
      canvasStep: "selecting-lens",
    });
  });

  it("parsePersonaId accepts valid ids and safely falls back to recruiter", () => {
    assert.equal(parsePersonaId("recruiter"), "recruiter");
    assert.equal(parsePersonaId("developer"), "developer");
    assert.equal(parsePersonaId("client"), "client");
    assert.equal(parsePersonaId("admin"), "recruiter");
    assert.equal(parsePersonaId(null), "recruiter");
    assert.equal(parsePersonaId(undefined), "recruiter");
    assert.equal(parsePersonaId(42), "recruiter");
  });
});
