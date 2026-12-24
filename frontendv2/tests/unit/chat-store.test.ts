import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CHAT_STORE_STORAGE_KEY,
  CHAT_STORE_VERSION,
  ChatStoreEnvelopeSchema,
  MAX_HISTORY_MESSAGES,
  MAX_HISTORY_TURN_CHARS,
  MAX_STORED_THREADS,
  MAX_THREAD_TITLE_CHARS,
  PersistedChatMessageSchema,
  PersistedChatThreadSchema,
  applyThreadUpsert,
  buildOutgoingHistory,
  clearChatStore,
  deleteStoredThread,
  removeThread,
  deriveThreadTitle,
  readChatStore,
  toPersistedMessage,
  toPersistedThread,
  upsertStoredThread,
  writeChatStore,
} from "../../src/features/portfolio-chat/chat-store";
import { parseCareerBlocks } from "../../src/features/portfolio-chat/adaptive-blocks";
import { metricsBlock } from "../fixtures/career-blocks";

function createMemoryStorage(initial: Record<string, string> = {}) {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    map,
    getItem(key: string): string | null {
      return map.has(key) ? (map.get(key) ?? null) : null;
    },
    setItem(key: string, value: string): void {
      map.set(key, value);
    },
    removeItem(key: string): void {
      map.delete(key);
    },
  };
}

describe("ChatStore foundational constants, title derivation, and Zod schemas (Phase 2)", () => {
  it("exposes canonical storage constants and bounds", () => {
    assert.equal(CHAT_STORE_STORAGE_KEY, "roselle-chat-store");
    assert.equal(CHAT_STORE_VERSION, 1);
    assert.equal(MAX_STORED_THREADS, 20);
    assert.equal(MAX_HISTORY_MESSAGES, 8);
    assert.equal(MAX_HISTORY_TURN_CHARS, 1000);
    assert.equal(MAX_THREAD_TITLE_CHARS, 50);
  });

  it("deriveThreadTitle collapses whitespace, truncates >50 chars to 49 + ellipsis, and falls back when empty", () => {
    assert.equal(
      deriveThreadTitle("   What   AWS\nsystems\thas Roselle built?  "),
      "What AWS systems has Roselle built?"
    );
    assert.equal(deriveThreadTitle("   \n\t  "), "New conversation");

    const exact50 = "a".repeat(50);
    assert.equal(deriveThreadTitle(exact50), exact50);

    const over50 = "b".repeat(65);
    const derived = deriveThreadTitle(over50);
    assert.equal([...derived].length, 50);
    assert.equal(derived, `${"b".repeat(49)}…`);
  });

  it("validates PersistedChatMessageSchema, PersistedChatThreadSchema, and ChatStoreEnvelopeSchema", () => {
    const validMsg = PersistedChatMessageSchema.safeParse({
      id: "msg-1",
      role: "user",
      content: "  Tell me about system architecture  ",
      createdAt: 1700000000000,
      isStreaming: true,
      error: "should be stripped",
    });
    assert.equal(validMsg.success, true);
    if (validMsg.success) {
      assert.equal("isStreaming" in validMsg.data, false);
      assert.equal("error" in validMsg.data, false);
      assert.equal(validMsg.data.content, "Tell me about system architecture");
    }

    const emptyMsg = PersistedChatMessageSchema.safeParse({
      id: "msg-2",
      role: "assistant",
      content: "   ",
      createdAt: 1700000000000,
    });
    assert.equal(emptyMsg.success, false);

    const validThread = PersistedChatThreadSchema.safeParse({
      id: "thread-1",
      title: "Tell me about system architecture",
      createdAt: 1700000000000,
      updatedAt: 1700000005000,
      messages: [
        {
          id: "msg-1",
          role: "user",
          content: "Tell me about system architecture",
          createdAt: 1700000000000,
        },
      ],
    });
    assert.equal(validThread.success, true);
    if (validThread.success) {
      // Defaults persona to recruiter when omitted (Clarification Q1)
      assert.equal(validThread.data.persona, "recruiter");
    }

    const badTimestamps = PersistedChatThreadSchema.safeParse({
      id: "thread-bad-ts",
      title: "Bad timestamps",
      persona: "developer",
      createdAt: 1700000005000,
      updatedAt: 1700000000000,
      messages: [
        {
          id: "msg-1",
          role: "user",
          content: "Hello",
          createdAt: 1700000000000,
        },
      ],
    });
    assert.equal(badTimestamps.success, false);

    const validEnvelope = ChatStoreEnvelopeSchema.safeParse({
      version: 1,
      threads: validThread.success ? [validThread.data] : [],
    });
    assert.equal(validEnvelope.success, true);
  });
});

describe("User Story 1: Automatic turn persistence, ordering, and persona restoration (T007)", () => {
  it("persists completed turns and manually stopped turns with partial assistant text, while skipping failed/zero-reply turns (Clarification Q2)", () => {
    const storage = createMemoryStorage();

    // Failed/zero-reply turn (user question only + errored empty assistant turn) -> NOT persisted
    const skipped = upsertStoredThread(
      {
        id: "thread-failed",
        persona: "developer",
        createdAt: 1000,
        updatedAt: 1005,
        messages: [
          { id: "u1", role: "user", content: "Will this fail?", createdAt: 1000 },
          {
            id: "a1",
            role: "assistant",
            content: "",
            createdAt: 1005,
            error: "HTTP 500",
          },
        ],
      },
      storage
    );
    assert.equal(skipped.threads.length, 0);
    assert.equal(storage.getItem(CHAT_STORE_STORAGE_KEY), null);

    // Completed turn (or stopped with non-empty partial assistant reply) -> persisted
    const saved = upsertStoredThread(
      {
        id: "thread-dev",
        persona: "developer",
        createdAt: 2000,
        updatedAt: 2500,
        messages: [
          {
            id: "u1",
            role: "user",
            content: "What AWS systems has Roselle built?",
            createdAt: 2000,
          },
          {
            id: "a1",
            role: "assistant",
            content: "Roselle built serverless pipelines on AWS.",
            createdAt: 2500,
            isStreaming: false,
          },
        ],
      },
      storage
    );
    assert.equal(saved.threads.length, 1);
    assert.equal(saved.threads[0]?.title, "What AWS systems has Roselle built?");
    assert.equal(saved.threads[0]?.persona, "developer");

    // Round-trip reload preserves messages and persona (Clarification Q1)
    const reloaded = readChatStore(storage);
    assert.equal(reloaded.threads.length, 1);
    assert.equal(reloaded.threads[0]?.id, "thread-dev");
    assert.equal(reloaded.threads[0]?.persona, "developer");
    assert.equal(reloaded.threads[0]?.messages.length, 2);
  });

  it("updates an existing thread in place and promotes it to the top of Recent chats by updatedAt desc", () => {
    const storage = createMemoryStorage();

    upsertStoredThread(
      {
        id: "thread-older",
        persona: "recruiter",
        createdAt: 1000,
        updatedAt: 1500,
        messages: [
          { id: "u1", role: "user", content: "First thread question", createdAt: 1000 },
          { id: "a1", role: "assistant", content: "First thread answer", createdAt: 1500 },
        ],
      },
      storage
    );

    upsertStoredThread(
      {
        id: "thread-newer",
        persona: "client",
        createdAt: 2000,
        updatedAt: 2500,
        messages: [
          { id: "u2", role: "user", content: "Second thread question", createdAt: 2000 },
          { id: "a2", role: "assistant", content: "Second thread answer", createdAt: 2500 },
        ],
      },
      storage
    );

    // Follow-up turn on thread-older updates in place, preserves original title/createdAt, updates persona & promotes to index 0
    const updated = upsertStoredThread(
      {
        id: "thread-older",
        persona: "developer",
        createdAt: 1000,
        updatedAt: 3500,
        messages: [
          { id: "u1", role: "user", content: "First thread question", createdAt: 1000 },
          { id: "a1", role: "assistant", content: "First thread answer", createdAt: 1500 },
          { id: "u3", role: "user", content: "Follow-up architecture deep dive", createdAt: 3000 },
          { id: "a3", role: "assistant", content: "Here is the architecture.", createdAt: 3500 },
        ],
      },
      storage
    );

    assert.equal(updated.threads.length, 2);
    assert.equal(updated.threads[0]?.id, "thread-older");
    assert.equal(updated.threads[0]?.title, "First thread question");
    assert.equal(updated.threads[0]?.persona, "developer");
    assert.equal(updated.threads[0]?.messages.length, 4);
    assert.equal(updated.threads[1]?.id, "thread-newer");
  });
});

describe("User Story 2: 20-thread storage cap and transient runtime field stripping (T013 / TC-1.3a-03)", () => {
  it("TC-1.3a-03: prunes the oldest thread by updatedAt when a 21st thread is created and never persists isStreaming or error fields", () => {
    const storage = createMemoryStorage();

    for (let i = 1; i <= 20; i++) {
      upsertStoredThread(
        {
          id: `thread-${i}`,
          persona: "recruiter",
          createdAt: i * 1000,
          updatedAt: i * 1000 + 500,
          messages: [
            {
              id: `u-${i}`,
              role: "user",
              content: `Question ${i}`,
              createdAt: i * 1000,
              isStreaming: false,
            },
            {
              id: `a-${i}`,
              role: "assistant",
              content: `Answer ${i}`,
              createdAt: i * 1000 + 500,
              isStreaming: true,
              error: null,
            },
          ],
        },
        storage
      );
    }

    // Create 21st thread -> oldest (thread-1, updatedAt 1500) must be pruned
    const after21 = upsertStoredThread(
      {
        id: "thread-21",
        persona: "developer",
        createdAt: 21000,
        updatedAt: 21500,
        messages: [
          {
            id: "u-21",
            role: "user",
            content: "Question 21",
            createdAt: 21000,
            isStreaming: true,
          },
          {
            id: "a-21",
            role: "assistant",
            content: "Answer 21",
            createdAt: 21500,
            isStreaming: true,
            error: null,
          },
        ],
      },
      storage
    );

    assert.equal(after21.threads.length, 20);
    assert.equal(after21.threads[0]?.id, "thread-21");
    assert.equal(
      after21.threads.some((t) => t.id === "thread-1"),
      false
    );
    assert.equal(
      after21.threads.some((t) => t.id === "thread-2"),
      true
    );

    const rawJson = storage.getItem(CHAT_STORE_STORAGE_KEY);
    assert.ok(rawJson);
    assert.equal(rawJson.includes("isStreaming"), false);
    assert.equal(rawJson.includes('"error"'), false);
  });

  it("toPersistedMessage, toPersistedThread, and defensive load clamping strip transient/unknown fields and cap >20 manually stored threads to 20", () => {
    const projectedMsg = toPersistedMessage({
      id: "m-1",
      role: "assistant",
      content: "  Clean reply  ",
      createdAt: 5000,
      isStreaming: true,
      error: null,
      ...({ extraRuntimeFlag: "drop-me" } as Record<string, unknown>),
    });
    assert.deepEqual(projectedMsg, {
      id: "m-1",
      role: "assistant",
      content: "  Clean reply  ",
      createdAt: 5000,
    });
    assert.equal(
      toPersistedMessage({
        id: "m-err",
        role: "assistant",
        content: "partial",
        createdAt: 5001,
        error: "Network drop",
      }),
      null
    );

    const projectedThread = toPersistedThread({
      id: "t-1",
      persona: "client",
      createdAt: 1000,
      updatedAt: 2000,
      messages: [
        { id: "u1", role: "user", content: "Client goal", createdAt: 1000, isStreaming: false },
        {
          id: "a1",
          role: "assistant",
          content: "Client outcome",
          createdAt: 2000,
          isStreaming: true,
        },
      ],
    });
    assert.ok(projectedThread);
    assert.equal("isStreaming" in (projectedThread.messages[1] ?? {}), false);

    // Defensive clamp when localStorage manually holds 25 threads
    const manualThreads = Array.from({ length: 25 }, (_, idx) => ({
      id: `manual-${idx + 1}`,
      title: `Manual ${idx + 1}`,
      persona: "recruiter",
      createdAt: (idx + 1) * 100,
      updatedAt: (idx + 1) * 100 + 50,
      messages: [
        { id: `mu-${idx}`, role: "user", content: "Hi", createdAt: (idx + 1) * 100 },
        { id: `ma-${idx}`, role: "assistant", content: "Hello", createdAt: (idx + 1) * 100 + 50 },
      ],
    }));
    const storage = createMemoryStorage({
      [CHAT_STORE_STORAGE_KEY]: JSON.stringify({ version: 1, threads: manualThreads }),
    });
    const clamped = readChatStore(storage);
    assert.equal(clamped.threads.length, 20);
    assert.equal(clamped.threads[0]?.id, "manual-25");
    assert.equal(
      clamped.threads.some((t) => t.id === "manual-5"),
      false
    );
  });
});

describe("User Story 3: Stateless 8-message outgoing history window (T015 / TC-1.3a-04)", () => {
  it("TC-1.3a-04: caps outgoing history to the trailing 8 completed messages in chronological order when active thread has 12 messages", () => {
    const twelveMessages = Array.from({ length: 12 }, (_, idx) => ({
      id: `msg-${idx + 1}`,
      role: (idx % 2 === 0 ? "user" : "assistant") as "user" | "assistant",
      content: `Turn ${idx + 1}`,
      createdAt: (idx + 1) * 1000,
    }));

    const history = buildOutgoingHistory(twelveMessages);
    assert.equal(history.length, 8);
    assert.equal(history[0]?.content, "Turn 5");
    assert.equal(history[7]?.content, "Turn 12");
  });

  it("includes all prior durable messages when fewer than 8 exist, excludes streaming/errored/empty turns, and truncates outgoing turn content to <= 1000 chars without mutating input", () => {
    const longAnswer = "x".repeat(1250);
    const messages = [
      { id: "m1", role: "user" as const, content: "Short question", createdAt: 1000 },
      { id: "m2", role: "assistant" as const, content: longAnswer, createdAt: 2000 },
      {
        id: "m3-err",
        role: "assistant" as const,
        content: "partial failed",
        createdAt: 3000,
        error: "HTTP 500",
      },
      {
        id: "m4-stream",
        role: "assistant" as const,
        content: "in flight",
        createdAt: 4000,
        isStreaming: true,
      },
      { id: "m5-empty", role: "user" as const, content: "   ", createdAt: 5000 },
    ];

    const history = buildOutgoingHistory(messages);
    assert.equal(history.length, 2);
    assert.equal(history[0]?.content, "Short question");
    assert.equal(history[1]?.content.length, 1000);
    // Input array message remains unmutated at full 1250 characters
    assert.equal(messages[1]?.content.length, 1250);
  });
});

describe("User Story 4: Resilient recovery from corrupted, outdated, or blocked storage (T017 / TC-1.3a-02)", () => {
  it("TC-1.3a-02: recovers cleanly to empty thread list on malformed JSON ('{bad'), unsupported version ({version: 99}), or invalid thread entries, and overwrites cleanly on next save", () => {
    const badJsonStorage = createMemoryStorage({
      [CHAT_STORE_STORAGE_KEY]: "{bad",
    });
    assert.deepEqual(readChatStore(badJsonStorage), { version: 1, threads: [] });

    const unsupportedVersionStorage = createMemoryStorage({
      [CHAT_STORE_STORAGE_KEY]: JSON.stringify({
        version: 99,
        threads: [{ id: "future", title: "Future", messages: [] }],
      }),
    });
    assert.deepEqual(readChatStore(unsupportedVersionStorage), { version: 1, threads: [] });

    const malformedNestedStorage = createMemoryStorage({
      [CHAT_STORE_STORAGE_KEY]: JSON.stringify({
        version: 1,
        threads: [
          {
            id: "broken-thread",
            title: "Missing message fields",
            persona: "recruiter",
            createdAt: 1000,
            updatedAt: 2000,
            messages: [{ id: "m1", role: "invalid-role", content: "" }],
          },
        ],
      }),
    });
    assert.deepEqual(readChatStore(malformedNestedStorage), { version: 1, threads: [] });

    // Next valid turn overwrites corrupted storage cleanly
    const recovered = upsertStoredThread(
      {
        id: "thread-clean",
        persona: "recruiter",
        createdAt: 5000,
        updatedAt: 5500,
        messages: [
          { id: "u1", role: "user", content: "Clean start", createdAt: 5000 },
          { id: "a1", role: "assistant", content: "Clean reply", createdAt: 5500 },
        ],
      },
      badJsonStorage
    );
    assert.equal(recovered.threads.length, 1);
    assert.equal(readChatStore(badJsonStorage).threads[0]?.id, "thread-clean");
  });

  it("FR-006: handles SecurityError / QuotaExceededError without throwing and preserves multi-turn state via applyThreadUpsert", () => {
    const throwingStorage = {
      getItem(): string | null {
        throw new Error("SecurityError: localStorage disabled");
      },
      setItem(): void {
        throw new Error("QuotaExceededError: quota exceeded");
      },
    };

    assert.doesNotThrow(() => {
      assert.deepEqual(readChatStore(throwingStorage), { version: 1, threads: [] });
      assert.equal(writeChatStore({ version: 1, threads: [] }, throwingStorage), false);
    });

    // Multi-turn in-memory state transition preserves prior threads even when storage fails
    const state1 = applyThreadUpsert([], {
      id: "mem-1",
      persona: "recruiter",
      createdAt: 1000,
      updatedAt: 1500,
      messages: [
        { id: "u1", role: "user", content: "First in-memory thread", createdAt: 1000 },
        { id: "a1", role: "assistant", content: "First reply", createdAt: 1500 },
      ],
    });
    assert.equal(state1.threads.length, 1);

    const state2 = applyThreadUpsert(state1.threads, {
      id: "mem-2",
      persona: "developer",
      createdAt: 2000,
      updatedAt: 2500,
      messages: [
        { id: "u2", role: "user", content: "Second in-memory thread", createdAt: 2000 },
        { id: "a2", role: "assistant", content: "Second reply", createdAt: 2500 },
      ],
    });
    assert.equal(state2.threads.length, 2);
    assert.equal(state2.threads[0]?.id, "mem-2");
    assert.equal(state2.threads[1]?.id, "mem-1");
  });
});

describe("unanswered turns (Edge case: failed turn with no assistant reply)", () => {
  const messages = [
    { id: "u1", role: "user" as const, content: "Failed question", createdAt: 1 },
    { id: "a1", role: "assistant" as const, content: "", createdAt: 2, error: "boom" },
    { id: "u2", role: "user" as const, content: "Stopped before reply", createdAt: 3 },
    { id: "u3", role: "user" as const, content: "Answered question", createdAt: 4 },
    { id: "a3", role: "assistant" as const, content: "Answer", createdAt: 5 },
  ];

  it("persists neither the unanswered question nor its error", () => {
    const thread = toPersistedThread({ id: "t", createdAt: 1, updatedAt: 5, messages });
    assert.deepEqual(
      thread?.messages.map((msg) => msg.id),
      ["u3", "a3"]
    );
    assert.equal(thread?.title, "Answered question");
  });

  it("excludes unanswered questions from outgoing history", () => {
    assert.deepEqual(buildOutgoingHistory(messages), [
      { role: "user", content: "Answered question" },
      { role: "assistant", content: "Answer" },
    ]);
  });
});

describe("career block persistence (GL-65)", () => {
  const reply = {
    id: "a1",
    role: "assistant" as const,
    content: "Summary",
    createdAt: 2,
  };

  it("saves blocks with the reply and omits the field when there are none", () => {
    const blocks = parseCareerBlocks([metricsBlock]);
    assert.deepEqual(toPersistedMessage({ ...reply, blocks })?.blocks, blocks);
    assert.equal("blocks" in toPersistedMessage({ ...reply, blocks: [] })!, false);
  });

  it("drops tampered stored blocks but keeps the text", () => {
    const parsed = PersistedChatMessageSchema.parse({
      ...reply,
      blocks: [{ type: "impact_metrics" }, metricsBlock],
    });
    assert.equal(parsed.content, "Summary");
    assert.deepEqual(parsed.blocks, [metricsBlock]);
    assert.equal(PersistedChatMessageSchema.parse({ ...reply, blocks: "junk" }).content, "Summary");
  });
});

describe("GL-70 manage saved chats", () => {
  const makeInput = (id: string, at: number) => ({
    id,
    createdAt: at,
    updatedAt: at,
    messages: [
      { id: `${id}-u`, role: "user" as const, content: "Q", createdAt: at },
      { id: `${id}-a`, role: "assistant" as const, content: "A", createdAt: at },
    ],
  });

  it("removeThread drops only the matching thread", () => {
    const a = applyThreadUpsert([], makeInput("a", 1)).threads;
    const both = applyThreadUpsert(a, makeInput("b", 2)).threads;
    assert.deepEqual(
      removeThread(both, "a").map((t) => t.id),
      ["b"]
    );
  });

  it("deleteStoredThread rewrites storage without the thread, same key and version", () => {
    const storage = createMemoryStorage();
    upsertStoredThread(makeInput("a", 1), storage);
    upsertStoredThread(makeInput("b", 2), storage);
    const next = deleteStoredThread("a", storage);
    assert.equal(next.version, CHAT_STORE_VERSION);
    assert.deepEqual(
      readChatStore(storage).threads.map((t) => t.id),
      ["b"]
    );
  });

  it("clearChatStore removes only the chat store key", () => {
    const storage = createMemoryStorage({ theme: "dark" });
    upsertStoredThread(makeInput("a", 1), storage);
    assert.equal(clearChatStore(storage), true);
    assert.equal(storage.map.has(CHAT_STORE_STORAGE_KEY), false);
    assert.equal(storage.map.get("theme"), "dark");
    assert.deepEqual(readChatStore(storage).threads, []);
  });

  it("clearChatStore returns false when storage is unavailable or throws", () => {
    assert.equal(clearChatStore(null), false);
    assert.equal(
      clearChatStore({
        removeItem() {
          throw new Error("denied");
        },
      }),
      false
    );
  });
});
