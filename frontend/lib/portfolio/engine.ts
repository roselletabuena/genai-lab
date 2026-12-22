import { resolveMockResponse } from "@/lib/mockup/mockResponses";
import type { UIBlock } from "@/lib/mockup/types";
import type { MvpPersonaId } from "./schema";

export interface PortfolioReply {
  text: string;
  blocks: UIBlock[];
  followUps: string[];
}

/**
 * Provider-agnostic reply generator.
 * Today: deterministic local engine backed by curated portfolio data.
 * Tomorrow: swap this function to call Amazon Bedrock ConverseStream with tool-use
 * without changing the /api/portfolio-chat SSE contract or frontend UI.
 */
export function generatePortfolioReply(message: string, persona: MvpPersonaId): PortfolioReply {
  const resolved = resolveMockResponse(message, persona);
  return {
    text: resolved.content,
    blocks: resolved.blocks,
    followUps: resolved.followUps,
  };
}
