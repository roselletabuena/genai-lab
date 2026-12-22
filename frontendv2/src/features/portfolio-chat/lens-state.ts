import { DEFAULT_PERSONA, type PersonaId } from "./lens-config";

export type CanvasStep = "selecting-lens" | "viewing-prompts";

export interface LensState {
  activeLens: PersonaId;
  canvasStep: CanvasStep;
}

const VALID_PERSONA_IDS: ReadonlySet<string> = new Set<PersonaId>([
  "recruiter",
  "developer",
  "client",
]);

export function parsePersonaId(value: unknown): PersonaId {
  if (typeof value === "string" && VALID_PERSONA_IDS.has(value)) {
    return value as PersonaId;
  }
  return DEFAULT_PERSONA;
}

export function createInitialLensState(): LensState {
  return {
    activeLens: DEFAULT_PERSONA,
    canvasStep: "selecting-lens",
  };
}

export function selectLensInline(_state: LensState, lens: PersonaId): LensState {
  return {
    activeLens: lens,
    canvasStep: "viewing-prompts",
  };
}

export function selectLensFromSidebar(_state: LensState, lens: PersonaId): LensState {
  return {
    activeLens: lens,
    canvasStep: "viewing-prompts",
  };
}

export function resetCanvasToLensCards(state: LensState): LensState {
  return {
    activeLens: state.activeLens,
    canvasStep: "selecting-lens",
  };
}
