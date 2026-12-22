"use client";

import { useState } from "react";
import { Check, Copy, FileCode2 } from "lucide-react";
import type { CodeSnippetBlockData } from "@/lib/mockup/types";

export function CodeSnippetBlock({ data }: { data: CodeSnippetBlockData }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(data.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback silently ignored in restricted contexts
    }
  };

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-[#09090B] text-zinc-100 overflow-hidden">
      <div className="px-4 py-2.5 border-b border-zinc-800 bg-[#111113] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <FileCode2 className="h-3.5 w-3.5 text-zinc-300 shrink-0" />
          <span className="text-[12px] font-mono text-zinc-200 truncate">{data.filename}</span>
          <span className="text-[11px] text-zinc-500 hidden sm:inline">({data.language})</span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium text-zinc-300 hover:text-white bg-zinc-800/80 hover:bg-zinc-700/80 transition-colors"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-zinc-100" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              Copy
            </>
          )}
        </button>
      </div>
      <pre className="p-4 overflow-x-auto text-[12.5px] leading-relaxed font-mono text-zinc-200">
        <code>{data.code}</code>
      </pre>
      {data.caption && (
        <div className="px-4 py-2 border-t border-zinc-800 bg-[#111113] text-[11.5px] text-zinc-400">
          {data.caption}
        </div>
      )}
    </div>
  );
}
