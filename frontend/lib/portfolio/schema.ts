import { z } from "zod";
import type { UIBlock } from "@/lib/mockup/types";

export const PersonaIdSchema = z.enum(["recruiter", "developer", "client"]);
export type MvpPersonaId = z.infer<typeof PersonaIdSchema>;

export const ChatHistoryItemSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string(),
});

export const PortfolioChatRequestSchema = z.object({
  message: z.string().trim().min(1, "Message is required").max(1000, "Message is too long"),
  persona: PersonaIdSchema,
  history: z.array(ChatHistoryItemSchema).max(20).optional().default([]),
});

export type PortfolioChatRequest = z.infer<typeof PortfolioChatRequestSchema>;

export type PortfolioSseEvent =
  | { type: "text_delta"; delta: string }
  | { type: "ui_block"; block: UIBlock }
  | { type: "follow_ups"; prompts: string[] }
  | { type: "done" }
  | { type: "error"; message: string };

export type MvpNavSection = "chat" | "profile" | "projects";

export interface MvpMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  personaContext: MvpPersonaId;
  blocks?: UIBlock[];
  followUps?: string[];
  isStreaming?: boolean;
  error?: string;
}

export interface MvpThread {
  id: string;
  title: string;
  updatedAt: string;
  messages: MvpMessage[];
}
