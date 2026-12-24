import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readChatStream } from "../../src/features/portfolio-chat/chat-stream";
import { metricsBlock } from "../fixtures/career-blocks";

function streamOf(...chunks: string[]): ReadableStream<Uint8Array> {
  return new ReadableStream({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(new TextEncoder().encode(chunk));
      }
      controller.close();
    },
  });
}

const frame = (event: unknown) => `data: ${JSON.stringify(event)}\n\n`;

async function collect(...chunks: string[]) {
  let text = "";
  const blocks: string[] = [];
  await readChatStream(streamOf(...chunks), {
    onDelta: (delta) => (text += delta),
    onBlock: (block) => blocks.push(block.id),
  });
  return { text, blocks };
}

describe("readChatStream (GL-65)", () => {
  it("delivers text and valid blocks, even when a frame is split across chunks", async () => {
    const block = frame({ type: "ui_block", block: metricsBlock });
    const result = await collect(
      frame({ type: "text_delta", delta: "Hi" }),
      block.slice(0, 20),
      block.slice(20)
    );
    assert.deepEqual(result, { text: "Hi", blocks: [metricsBlock.id] });
  });

  it("ignores invalid blocks, unknown frames and unparseable data", async () => {
    const result = await collect(
      frame({ type: "ui_block", block: { type: "unknown_block" } }),
      frame({ type: "ui_block" }),
      frame({ type: "follow_ups", prompts: ["x"] }),
      "data: {broken\n\n",
      "data: null\n\n",
      frame({ type: "text_delta", delta: "still here" })
    );
    assert.deepEqual(result, { text: "still here", blocks: [] });
  });

  it("throws on an error frame", async () => {
    await assert.rejects(collect(frame({ type: "error", message: "boom" })), /boom/);
  });
});
