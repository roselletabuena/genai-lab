import { NextRequest } from "next/server";
import { generatePortfolioReply } from "@/lib/portfolio/engine";
import { PortfolioChatRequestSchema, type PortfolioSseEvent } from "@/lib/portfolio/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function encodeSseEvent(event: PortfolioSseEvent): Uint8Array {
  return new TextEncoder().encode(`data: ${JSON.stringify(event)}\n\n`);
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve();
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true }
    );
  });
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = PortfolioChatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid request", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { message, persona } = parsed.data;
  const reply = generatePortfolioReply(message, persona);
  const { signal } = request;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        // Brief initial latency to mirror live model TTFT
        await sleep(220, signal);
        if (signal.aborted) {
          controller.close();
          return;
        }

        // Stream prose tokens in small natural chunks
        const words = reply.text.split(" ");
        for (let i = 0; i < words.length; i += 2) {
          if (signal.aborted) {
            controller.close();
            return;
          }
          const chunk = words.slice(i, i + 2).join(" ");
          const suffix = i + 2 < words.length ? " " : "";
          controller.enqueue(encodeSseEvent({ type: "text_delta", delta: chunk + suffix }));
          await sleep(24, signal);
        }

        // Emit structured UI blocks sequentially after prose completes
        for (const block of reply.blocks) {
          if (signal.aborted) {
            controller.close();
            return;
          }
          controller.enqueue(encodeSseEvent({ type: "ui_block", block }));
          await sleep(70, signal);
        }

        if (!signal.aborted && reply.followUps.length > 0) {
          controller.enqueue(encodeSseEvent({ type: "follow_ups", prompts: reply.followUps }));
        }

        if (!signal.aborted) {
          controller.enqueue(encodeSseEvent({ type: "done" }));
        }
        controller.close();
      } catch {
        if (!signal.aborted) {
          controller.enqueue(
            encodeSseEvent({ type: "error", message: "Stream interrupted unexpectedly." })
          );
          controller.close();
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
