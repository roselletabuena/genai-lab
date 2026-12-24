"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { copyToClipboard } from "../clipboard";

const CONFIRMATION_MS = 2000;

const LABELS = {
  idle: "Copy",
  copied: "Copied",
  failed: "Copy failed",
} as const;

export function CopyReplyButton({ text }: { text: string }) {
  const [status, setStatus] = useState<keyof typeof LABELS>("idle");
  const timerRef = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const handleCopy = async () => {
    const copied = await copyToClipboard(text, navigator.clipboard);
    setStatus(copied ? "copied" : "failed");
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setStatus("idle"), CONFIRMATION_MS);
  };

  const Icon = status === "copied" ? Check : Copy;

  return (
    <>
      <button
        type="button"
        data-testid="copy-reply-button"
        aria-label="Copy reply"
        onClick={() => void handleCopy()}
        className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] px-2 py-1 text-xs text-[var(--fg-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--fg-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring-focus)]"
      >
        <Icon className="h-3 w-3" aria-hidden="true" />
        <span>{LABELS[status]}</span>
      </button>
      <span role="status" className="sr-only">
        {status === "idle" ? "" : LABELS[status]}
      </span>
    </>
  );
}
