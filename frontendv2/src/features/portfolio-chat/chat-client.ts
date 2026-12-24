import type { OutgoingHistoryTurn } from "./chat-store";
import { readChatFrames } from "./chat-stream";
import type { PersonaId } from "./lens-config";

export interface ChatRequest {
  message: string;
  persona: PersonaId;
  history: OutgoingHistoryTurn[];
}

export type ChatErrorKind = "rate_limited" | "daily_cap" | "http" | "network" | "stream";

export interface ChatError {
  kind: ChatErrorKind;
  status?: number;
  message: string;
}

export interface ChatStreamHandlers {
  onTextDelta(delta: string): void;
  /** Receives the raw `block` of a ui_block frame; validation is the caller's job. */
  onBlock(block: unknown): void;
  onFollowUps(prompts: string[]): void;
  onDone(): void;
  onError(error: ChatError): void;
}

const MESSAGES: Record<ChatErrorKind, string> = {
  rate_limited: "You're sending messages too quickly. Please wait a moment and try again.",
  daily_cap: "The daily chat limit has been reached. Please try again tomorrow.",
  http: "The assistant is unavailable right now.",
  network: "Couldn't reach the assistant. Check your connection and try again.",
  stream: "The reply was interrupted. Please try again.",
};

function chatError(kind: ChatErrorKind, status?: number): ChatError {
  if (status === undefined) {
    return { kind, message: MESSAGES[kind] };
  }
  const message = kind === "http" ? `${MESSAGES.http} (HTTP ${status})` : MESSAGES[kind];
  return { kind, status, message };
}

/** `${base}/api/chat` with trailing slashes stripped; an unset base means same-origin. */
export function resolveChatUrl(base: string | undefined): string {
  return `${(base ?? "").replace(/\/+$/, "")}/api/chat`;
}

async function classifyTooManyRequests(response: Response): Promise<ChatError> {
  try {
    const body = (await response.json()) as { error?: unknown } | null;
    if (body?.error === "daily_cap_reached") {
      return chatError("daily_cap", 429);
    }
  } catch {
    // An unparseable body is treated as a plain rate limit.
  }
  return chatError("rate_limited", 429);
}

/**
 * Posts a question to the chat API and relays the SSE reply to `handlers`.
 * Never throws. Once `signal` aborts no handler is called; otherwise exactly one of
 * `onDone` or `onError` ends the call.
 */
export async function streamChat(
  request: ChatRequest,
  handlers: ChatStreamHandlers,
  signal: AbortSignal
): Promise<void> {
  const emit = (call: () => void) => {
    if (!signal.aborted) {
      call();
    }
  };

  let response: Response;
  try {
    response = await fetch(resolveChatUrl(process.env.NEXT_PUBLIC_API_BASE_URL), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
      signal,
    });
  } catch {
    emit(() => handlers.onError(chatError("network")));
    return;
  }

  if (!response.ok) {
    const error =
      response.status === 429
        ? await classifyTooManyRequests(response)
        : chatError("http", response.status);
    emit(() => handlers.onError(error));
    return;
  }

  if (!response.body) {
    emit(() => handlers.onError(chatError("stream")));
    return;
  }

  let ended = false;
  try {
    await readChatFrames(response.body, (frame) => {
      if (signal.aborted) {
        return false;
      }
      switch (frame.type) {
        case "text_delta":
          handlers.onTextDelta(frame.delta);
          return;
        case "ui_block":
          handlers.onBlock(frame.block);
          return;
        case "follow_ups":
          handlers.onFollowUps(frame.prompts);
          return;
        case "done":
          ended = true;
          handlers.onDone();
          return false;
        case "error":
          ended = true;
          handlers.onError(chatError("stream"));
          return false;
      }
    });
  } catch {
    // A read that fails after the response began is a dropped stream.
  }

  if (!ended) {
    emit(() => handlers.onError(chatError("stream")));
  }
}
