"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { CodeSnippetData } from "../../adaptive-blocks";
import { copyToClipboard } from "../../clipboard";
import { BlockCard } from "./block-card";

const CONFIRMATION_MS = 2000;
const LABELS = { idle: "Copy", copied: "Copied", failed: "Copy failed" } as const;

export function CodeSnippetBlock({ data }: { data: CodeSnippetData }) {
  const [status, setStatus] = useState<keyof typeof LABELS>("idle");
  const timerRef = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const handleCopy = async () => {
    const copied = await copyToClipboard(data.code, navigator.clipboard);
    setStatus(copied ? "copied" : "failed");
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setStatus("idle"), CONFIRMATION_MS);
  };

  const Icon = status === "copied" ? Check : Copy;

  return (
    <BlockCard title={data.title} kind={data.type}>
      <div className="flex items-center justify-between gap-3 border-b border-zinc-100 px-4 py-2 dark:border-zinc-800/80">
        <div className="min-w-0 truncate font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
          {data.filename} · {data.language}
        </div>
        <button
          type="button"
          data-testid="copy-code-button"
          onClick={() => void handleCopy()}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-zinc-200 px-2 py-1 text-[11px] font-medium text-zinc-800 transition-colors hover:bg-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
        >
          <Icon className="h-3 w-3" aria-hidden="true" />
          {LABELS[status]}
        </button>
        <span role="status" className="sr-only">
          {status === "idle" ? "" : LABELS[status]}
        </span>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-[12px] leading-relaxed text-zinc-800 dark:text-zinc-200">
        <code>{data.code}</code>
      </pre>
      {data.caption && (
        <p className="border-t border-zinc-100 px-4 py-2 text-[12px] text-zinc-500 dark:border-zinc-800/80 dark:text-zinc-400">
          {data.caption}
        </p>
      )}
    </BlockCard>
  );
}
