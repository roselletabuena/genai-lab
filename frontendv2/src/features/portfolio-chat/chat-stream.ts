import { parseCareerBlock, type CareerBlock } from "./adaptive-blocks";

export interface ChatStreamHandlers {
  onDelta: (delta: string) => void;
  onBlock: (block: CareerBlock) => void;
}

interface ChatStreamEvent {
  type?: unknown;
  delta?: unknown;
  block?: unknown;
  message?: unknown;
}

function handleFrame(frame: string, handlers: ChatStreamHandlers): void {
  const line = frame.split("\n").find((entry) => entry.startsWith("data:"));
  if (!line) {
    return;
  }

  let event: ChatStreamEvent | null;
  try {
    event = JSON.parse(line.slice(5).trim()) as ChatStreamEvent | null;
  } catch {
    return;
  }

  if (event?.type === "text_delta" && typeof event.delta === "string") {
    handlers.onDelta(event.delta);
  } else if (event?.type === "ui_block") {
    const block = parseCareerBlock(event.block);
    if (block) {
      handlers.onBlock(block);
    }
  } else if (event?.type === "error") {
    throw new Error(typeof event.message === "string" ? event.message : "Stream error");
  }
}

/** Reads the chat SSE body, ignoring frames it does not recognise. */
export async function readChatStream(
  body: ReadableStream<Uint8Array>,
  handlers: ChatStreamHandlers
): Promise<void> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    buffer += decoder.decode(value, { stream: true });
    const frames = buffer.split("\n\n");
    buffer = frames.pop() ?? "";
    for (const frame of frames) {
      handleFrame(frame, handlers);
    }
  }
}
