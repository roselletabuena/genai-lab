import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  resolveChatUrl,
  streamChat,
  type ChatError,
  type ChatRequest,
} from "../../src/features/portfolio-chat/chat-client";

const request: ChatRequest = { message: "Hi", persona: "recruiter", history: [] };
const frame = (event: unknown) => `data: ${JSON.stringify(event)}\n\n`;
const realFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = realFetch;
});

function mockFetch(impl: (url: string, init: RequestInit) => Promise<Response>) {
  const calls: { url: string; body: unknown }[] = [];
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(input), body: JSON.parse(String(init?.body ?? "null")) });
    return impl(String(input), init ?? {});
  }) as typeof fetch;
  return calls;
}

const sse = (...frames: string[]) =>
  new Response(frames.join(""), { status: 200, headers: { "Content-Type": "text/event-stream" } });

async function run(signal = new AbortController().signal) {
  const log: string[] = [];
  let error: ChatError | null = null;
  await streamChat(
    request,
    {
      onTextDelta: (d) => log.push(`text:${d}`),
      onBlock: () => log.push("block"),
      onFollowUps: (p) => log.push(`follow:${p.join("|")}`),
      onDone: () => log.push("done"),
      onError: (e) => {
        error = e;
        log.push("error");
      },
    },
    signal
  );
  return { log, error: error as ChatError | null };
}

describe("resolveChatUrl (GL-69)", () => {
  it("strips trailing slashes and defaults to same-origin", () => {
    assert.equal(resolveChatUrl(undefined), "/api/chat");
    assert.equal(resolveChatUrl("http://localhost:8000//"), "http://localhost:8000/api/chat");
  });
});

describe("streamChat (GL-69)", () => {
  it("streams text, blocks, follow-ups and done in order, sending the request body", async () => {
    const calls = mockFetch(async () =>
      sse(
        frame({ type: "text_delta", delta: "A" }),
        frame({ type: "mystery" }),
        frame({ type: "ui_block", block: { type: "x" } }),
        frame({ type: "follow_ups", prompts: ["q1", "q2"] }),
        frame({ type: "done" })
      )
    );
    const { log, error } = await run();
    assert.deepEqual(log, ["text:A", "block", "follow:q1|q2", "done"]);
    assert.equal(error, null);
    assert.deepEqual(calls[0].body, request);
  });

  it("maps 429 bodies to rate_limited or daily_cap", async () => {
    mockFetch(async () => Response.json({ error: "daily_cap_reached" }, { status: 429 }));
    assert.equal((await run()).error?.kind, "daily_cap");
    mockFetch(async () => Response.json({ error: "rate_limit_exceeded" }, { status: 429 }));
    assert.equal((await run()).error?.kind, "rate_limited");
    mockFetch(async () => new Response("not json", { status: 429 }));
    assert.equal((await run()).error?.kind, "rate_limited");
  });

  it("maps other non-2xx responses to http with the status", async () => {
    mockFetch(async () => new Response("", { status: 503 }));
    const { error } = await run();
    assert.equal(error?.kind, "http");
    assert.equal(error?.status, 503);
  });

  it("maps a rejected fetch to network", async () => {
    mockFetch(async () => {
      throw new TypeError("offline");
    });
    assert.equal((await run()).error?.kind, "network");
  });

  it("treats an error frame, or a stream ending without done, as a stream error", async () => {
    mockFetch(async () =>
      sse(frame({ type: "text_delta", delta: "A" }), frame({ type: "error", message: "secret" }))
    );
    let result = await run();
    assert.equal(result.error?.kind, "stream");
    assert.doesNotMatch(result.error?.message ?? "", /secret/);
    assert.deepEqual(result.log, ["text:A", "error"]);

    mockFetch(async () => sse(frame({ type: "text_delta", delta: "A" })));
    result = await run();
    assert.equal(result.error?.kind, "stream");
    assert.deepEqual(result.log, ["text:A", "error"]);
  });

  it("calls no handler and logs nothing when aborted", async () => {
    const controller = new AbortController();
    mockFetch(async () => {
      controller.abort();
      throw new DOMException("aborted", "AbortError");
    });
    const logged: unknown[] = [];
    const original = console.error;
    console.error = (...args: unknown[]) => logged.push(args);
    try {
      const { log } = await run(controller.signal);
      assert.deepEqual(log, []);
    } finally {
      console.error = original;
    }
    assert.deepEqual(logged, []);
  });
});
