import { z } from "zod";
import { parseCareerBlocks, type CareerBlock } from "./adaptive-blocks";
import type { PersonaId } from "./lens-config";

export const CHAT_STORE_STORAGE_KEY = "roselle-chat-store" as const;
export const CHAT_STORE_VERSION = 1 as const;
export const MAX_STORED_THREADS = 20 as const;
export const MAX_HISTORY_MESSAGES = 8 as const;
export const MAX_HISTORY_TURN_CHARS = 1000 as const;
export const MAX_THREAD_TITLE_CHARS = 50 as const;

export type { PersonaId };
export type ChatRole = "user" | "assistant";

export const PersonaIdSchema = z.enum(["recruiter", "developer", "client"]);
export const ChatRoleSchema = z.enum(["user", "assistant"]);

export const PersistedChatMessageSchema = z.object({
  id: z.string().min(1),
  role: ChatRoleSchema,
  content: z.string().trim().min(1),
  createdAt: z.number().int().nonnegative(),
  // Lens the turn was asked under; absent on threads saved before it was recorded.
  persona: PersonaIdSchema.optional().catch(undefined),
  // Re-validated on every read: browser storage can be edited by hand.
  blocks: z
    .unknown()
    .transform((value): CareerBlock[] => parseCareerBlocks(value))
    .optional(),
});

export type PersistedChatMessage = z.infer<typeof PersistedChatMessageSchema>;

export interface RuntimeChatMessage extends PersistedChatMessage {
  isStreaming?: boolean;
  error?: string | null;
}

export const PersistedChatThreadSchema = z
  .object({
    id: z.string().min(1),
    // Read validation allows up to 60 chars headroom while deriveThreadTitle generates <= 50 chars.
    title: z.string().trim().min(1).max(60),
    persona: PersonaIdSchema.default("recruiter"),
    createdAt: z.number().int().nonnegative(),
    updatedAt: z.number().int().nonnegative(),
    messages: z.array(PersistedChatMessageSchema).min(1),
  })
  .refine((thread) => thread.updatedAt >= thread.createdAt, {
    message: "updatedAt must be greater than or equal to createdAt",
    path: ["updatedAt"],
  });

export type PersistedChatThread = z.infer<typeof PersistedChatThreadSchema>;

export const ChatStoreEnvelopeSchema = z.object({
  version: z.literal(CHAT_STORE_VERSION),
  threads: z.array(PersistedChatThreadSchema),
});

export type ChatStoreEnvelope = z.infer<typeof ChatStoreEnvelopeSchema>;

export interface OutgoingHistoryTurn {
  role: ChatRole;
  content: string;
}

export interface UpsertThreadInput {
  id: string;
  title?: string;
  persona?: PersonaId;
  createdAt: number;
  updatedAt: number;
  messages: readonly RuntimeChatMessage[];
}

export type StorageReader = Pick<Storage, "getItem">;
export type StorageWriter = Pick<Storage, "setItem">;
export type StorageRemover = Pick<Storage, "removeItem">;
export type StorageAdapter = StorageReader & StorageWriter;

export function getDefaultStorage(): Storage | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function createEmptyChatStore(): ChatStoreEnvelope {
  return {
    version: CHAT_STORE_VERSION,
    threads: [],
  };
}

export function deriveThreadTitle(rawText: string): string {
  const normalized = rawText.replace(/\s+/g, " ").trim();
  if (!normalized) {
    return "New conversation";
  }
  const codePoints = [...normalized];
  if (codePoints.length <= MAX_THREAD_TITLE_CHARS) {
    return normalized;
  }
  return `${codePoints.slice(0, MAX_THREAD_TITLE_CHARS - 1).join("")}…`;
}

export function readChatStore(storage?: StorageReader | null): ChatStoreEnvelope {
  const target = storage === undefined ? getDefaultStorage() : storage;
  if (!target) {
    return createEmptyChatStore();
  }
  try {
    const raw = target.getItem(CHAT_STORE_STORAGE_KEY);
    if (!raw) {
      return createEmptyChatStore();
    }
    const parsedJson: unknown = JSON.parse(raw);
    const result = ChatStoreEnvelopeSchema.safeParse(parsedJson);
    if (!result.success) {
      return createEmptyChatStore();
    }
    const sorted = [...result.data.threads]
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, MAX_STORED_THREADS);
    return {
      version: CHAT_STORE_VERSION,
      threads: sorted,
    };
  } catch {
    return createEmptyChatStore();
  }
}

export function writeChatStore(
  envelope: ChatStoreEnvelope,
  storage?: StorageWriter | null
): boolean {
  const target = storage === undefined ? getDefaultStorage() : storage;
  if (!target) {
    return false;
  }
  try {
    target.setItem(CHAT_STORE_STORAGE_KEY, JSON.stringify(envelope));
    return true;
  } catch {
    return false;
  }
}

export function toPersistedMessage(message: RuntimeChatMessage): PersistedChatMessage | null {
  if (message.error || message.content.trim().length === 0) {
    return null;
  }
  return {
    id: message.id,
    role: message.role,
    content: message.content,
    createdAt: message.createdAt,
    ...(message.persona ? { persona: message.persona } : {}),
    ...(message.blocks?.length ? { blocks: message.blocks } : {}),
  };
}

/** Drops failed or zero-reply turns: a question only counts once a reply with text follows it. */
function dropUnansweredTurns(messages: readonly RuntimeChatMessage[]): RuntimeChatMessage[] {
  const usable = messages.filter((msg) => toPersistedMessage(msg) !== null);
  const answered = new Set(usable);
  return usable.filter((msg) => {
    if (msg.role !== "user") {
      return true;
    }
    const next = messages[messages.indexOf(msg) + 1];
    return next?.role === "assistant" && answered.has(next);
  });
}

export function toPersistedThread(
  input: UpsertThreadInput,
  existing?: Pick<PersistedChatThread, "title" | "createdAt">
): PersistedChatThread | null {
  const durableMessages: PersistedChatMessage[] = [];
  for (const msg of dropUnansweredTurns(input.messages)) {
    const projected = toPersistedMessage(msg);
    if (projected) {
      durableMessages.push(projected);
    }
  }

  const hasAssistantReply = durableMessages.some((msg) => msg.role === "assistant");
  if (!hasAssistantReply || durableMessages.length === 0) {
    return null;
  }

  const firstUserMessage = durableMessages.find((msg) => msg.role === "user");
  const resolvedTitle =
    existing?.title ??
    (input.title && input.title.trim().length > 0
      ? deriveThreadTitle(input.title)
      : deriveThreadTitle(firstUserMessage?.content ?? durableMessages[0]?.content ?? ""));

  const createdAt = existing ? existing.createdAt : input.createdAt;
  const updatedAt = Math.max(createdAt, input.updatedAt);
  const persona: PersonaId = PersonaIdSchema.catch("recruiter").parse(input.persona);

  return {
    id: input.id,
    title: resolvedTitle,
    persona,
    createdAt,
    updatedAt,
    messages: durableMessages,
  };
}

export interface ApplyThreadUpsertResult {
  threads: PersistedChatThread[];
  persistedThread: PersistedChatThread | null;
}

export function applyThreadUpsert(
  currentThreads: readonly PersistedChatThread[],
  input: UpsertThreadInput
): ApplyThreadUpsertResult {
  const existing = currentThreads.find((thread) => thread.id === input.id);
  const candidate = toPersistedThread(input, existing);
  if (!candidate) {
    return {
      threads: [...currentThreads],
      persistedThread: null,
    };
  }

  const remaining = currentThreads.filter((thread) => thread.id !== input.id);
  const nextThreads = [candidate, ...remaining]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, MAX_STORED_THREADS);

  return {
    threads: nextThreads,
    persistedThread: candidate,
  };
}

export function upsertStoredThread(
  input: UpsertThreadInput,
  storage?: StorageAdapter | null
): ChatStoreEnvelope {
  const current = readChatStore(storage);
  const { threads, persistedThread } = applyThreadUpsert(current.threads, input);
  if (!persistedThread) {
    return current;
  }

  const nextEnvelope: ChatStoreEnvelope = {
    version: CHAT_STORE_VERSION,
    threads,
  };

  writeChatStore(nextEnvelope, storage);
  return nextEnvelope;
}

export function removeThread(
  currentThreads: readonly PersistedChatThread[],
  threadId: string
): PersistedChatThread[] {
  return currentThreads.filter((thread) => thread.id !== threadId);
}

/** Removes one saved thread from storage; the other threads are rewritten untouched. */
export function deleteStoredThread(
  threadId: string,
  storage?: StorageAdapter | null
): ChatStoreEnvelope {
  const current = readChatStore(storage);
  const nextEnvelope: ChatStoreEnvelope = {
    version: CHAT_STORE_VERSION,
    threads: removeThread(current.threads, threadId),
  };
  writeChatStore(nextEnvelope, storage);
  return nextEnvelope;
}

/** Clears saved chats only: removes the chat store key and nothing else (e.g. theme preference). */
export function clearChatStore(storage?: StorageRemover | null): boolean {
  let target: StorageRemover | null;
  if (storage === undefined) {
    target = getDefaultStorage();
  } else {
    target = storage;
  }
  if (!target) {
    return false;
  }
  try {
    target.removeItem(CHAT_STORE_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function buildOutgoingHistory(
  messages: readonly RuntimeChatMessage[],
  maxMessages: number = MAX_HISTORY_MESSAGES
): OutgoingHistoryTurn[] {
  if (maxMessages <= 0) {
    return [];
  }

  const eligible: OutgoingHistoryTurn[] = [];
  for (const msg of dropUnansweredTurns(messages)) {
    if (msg.isStreaming) {
      continue;
    }
    const trimmed = msg.content.trim();
    const boundedContent =
      trimmed.length > MAX_HISTORY_TURN_CHARS ? trimmed.slice(0, MAX_HISTORY_TURN_CHARS) : trimmed;
    eligible.push({
      role: msg.role,
      content: boundedContent,
    });
  }

  return eligible.slice(-maxMessages);
}
