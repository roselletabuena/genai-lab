"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { copyToClipboard } from "../clipboard";

const CONFIRMATION_MS = 2000;

const LABELS = {
  idle: "Copy email",
  copied: "Copied email",
  failed: "Copy failed",
} as const;

export function CopyEmailButton({ email }: { email: string }) {
  const [status, setStatus] = useState<keyof typeof LABELS>("idle");
  const timerRef = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const handleCopy = async () => {
    const copied = await copyToClipboard(email, navigator.clipboard);
    setStatus(copied ? "copied" : "failed");
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setStatus("idle"), CONFIRMATION_MS);
  };

  const Icon = status === "copied" ? Check : Copy;

  return (
    <>
      <button
        type="button"
        data-testid="copy-email-button"
        onClick={() => void handleCopy()}
        className="inline-flex min-w-36 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm font-medium text-[var(--fg-primary)] transition-colors hover:bg-[var(--bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring-focus)]"
      >
        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        {LABELS[status]}
      </button>
      <span role="status" className="sr-only">
        {status === "idle" ? "" : LABELS[status]}
      </span>
    </>
  );
}
