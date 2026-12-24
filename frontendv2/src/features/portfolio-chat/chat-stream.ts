import { parseCareerBlock, type CareerBlock } from "./adaptive-blocks";

export interface ChatStreamHandlers {
  onDelta: (delta: string) => void;
  onBlock: (block: CareerBlock) => void;
}

/** A decoded SSE frame the chat client understands; unknown frame types never reach it. */
export type ChatFrame =
  | { type: "text_delta"; delta: string }
  | { type: "ui_block"; block: unknown }
  | { type: "follow_ups"; prompts: string[] }
  | { type: "done" }
  | { type: "error"; message: string };

function decodeFrame(frame: string): ChatFrame | null {
  const line = frame.split("\n").find((entry) => entry.startsWith("data:"));
  if (!line) {
    return null;
  }

  let event: Record<string, unknown> | null;
  try {
    event = JSON.parse(line.slice(5).trim()) as Record<string, unknown> | null;
  } catch {
    return null;
  }
  if (!event || typeof event !== "object") {
    return null;
  }

  switch (event.type) {
    case "text_delta":
      return typeof event.delta === "string" ? { type: "text_delta", delta: event.delta } : null;
    case "ui_block":
      return { type: "ui_block", block: event.block };
    case "follow_ups":
      return Array.isArray(event.prompts)
        ? {
            type: "follow_ups",
            prompts: event.prompts.filter(
              (prompt): prompt is string => typeof prompt === "string" && prompt.trim().length > 0
            ),
          }
        : null;
    case "done":
      return { type: "done" };
    case "error":
      return {
        type: "error",
        message: typeof event.message === "string" ? event.message : "Stream error",
      };
    default:
      return null;
  }
}

/**
 * Reads the SSE body and calls `onFrame` for each recognised frame. Returning `false` from
 * `onFrame` stops reading. Resolves when the body ends or reading was stopped.
 */
export async function readChatFrames(
  body: ReadableStream<Uint8Array>,
  onFrame: (frame: ChatFrame) => boolean | void
): Promise<void> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        return;
      }
      buffer += decoder.decode(value, { stream: true });
      const frames = buffer.split("\n\n");
      buffer = frames.pop() ?? "";
      for (const raw of frames) {
        const frame = decodeFrame(raw);
        if (frame && onFrame(frame) === false) {
          return;
        }
      }
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }
}

/** Reads the chat SSE body, ignoring frames it does not recognise. */
export async function readChatStream(
  body: ReadableStream<Uint8Array>,
  handlers: ChatStreamHandlers
): Promise<void> {
  await readChatFrames(body, (frame) => {
    if (frame.type === "text_delta") {
      handlers.onDelta(frame.delta);
    } else if (frame.type === "ui_block") {
      const block = parseCareerBlock(frame.block);
      if (block) {
        handlers.onBlock(block);
      }
    } else if (frame.type === "error") {
      throw new Error(frame.message);
    }
  });
}
