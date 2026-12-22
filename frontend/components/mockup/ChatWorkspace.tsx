"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Sparkles, Terminal } from "lucide-react";
import { PERSONA_CONFIGS } from "@/lib/mockup/mockPortfolioData";
import type { ChatMessage, MockupSettings, PersonaId } from "@/lib/mockup/types";
import { AdaptiveBlockRegistry } from "./adaptive/AdaptiveBlockRegistry";

interface ChatWorkspaceProps {
  persona: PersonaId;
  messages: ChatMessage[];
  isStreaming: boolean;
  onSendMessage: (prompt: string) => void;
  settings: MockupSettings;
}

/**
 * Lightweight, safe Markdown renderer for mock prose (paragraphs, bold, inline code, bullet lists).
 * Never uses dangerouslySetInnerHTML.
 */
function renderInlineFormatting(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-zinc-950 dark:text-zinc-50">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[12.5px] text-teal-800 dark:text-teal-300"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function FormattedProse({ content }: { content: string }) {
  const paragraphs = content.split(/\n\n+/);
  return (
    <div className="space-y-3 text-[14.5px] leading-[1.68] text-zinc-700 dark:text-zinc-300">
      {paragraphs.map((para, idx) => (
        <p key={idx}>{renderInlineFormatting(para)}</p>
      ))}
    </div>
  );
}

export function ChatWorkspace({
  persona,
  messages,
  isStreaming,
  onSendMessage,
  settings,
}: ChatWorkspaceProps) {
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const personaConfig = PERSONA_CONFIGS[persona];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isStreaming]);

  const handleSubmit = () => {
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;
    setInput("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
    onSendMessage(trimmed);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Scrollable Conversation Area */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6">
        {messages.length === 0 ? (
          /* Personalized Initial Chat Screen */
          <div className="max-w-[760px] mx-auto pt-12 sm:pt-20 pb-10 space-y-8">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-teal-200/80 dark:border-teal-900 bg-teal-50/70 dark:bg-teal-950/40 px-3 py-1 text-[12px] font-medium text-teal-800 dark:text-teal-300">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{personaConfig.label} workspace</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                {personaConfig.welcomeHeadline}
              </h1>
              <p className="text-[14.5px] leading-relaxed text-zinc-600 dark:text-zinc-400 max-w-2xl">
                {personaConfig.welcomeSubtext}
              </p>
            </div>

            {/* Persona-Specific Suggested Prompts */}
            <div className="space-y-2.5">
              <div className="text-[12px] font-medium text-zinc-500 dark:text-zinc-400">
                Suggested prompts for {personaConfig.label.toLowerCase()}s
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {personaConfig.suggestedPrompts.map((item) => (
                  <button
                    key={item.prompt}
                    type="button"
                    onClick={() => onSendMessage(item.prompt)}
                    className="group text-left rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141820] p-4 hover:border-teal-600/60 dark:hover:border-teal-400/60 hover:bg-teal-50/20 dark:hover:bg-teal-950/15 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-[13px] font-medium text-zinc-900 dark:text-zinc-100">
                        {item.label}
                      </span>
                      <span className="text-[11px] font-mono text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 px-2 py-0.5 rounded">
                        {item.tag}
                      </span>
                    </div>
                    <p className="text-[13px] text-zinc-600 dark:text-zinc-400 leading-snug">
                      {item.prompt}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* Active Message Thread */
          <div className="max-w-[780px] mx-auto py-8 space-y-8">
            {messages.map((msg) => {
              if (msg.role === "user") {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl rounded-br-sm border border-zinc-200 dark:border-zinc-700/80 bg-zinc-100/90 dark:bg-[#1B202B] px-4 py-3 text-[14.5px] leading-relaxed text-zinc-950 dark:text-zinc-50">
                      {msg.content}
                    </div>
                  </div>
                );
              }

              return (
                <div key={msg.id} className="flex items-start gap-3.5">
                  <div className="mt-0.5 h-7 w-7 rounded-lg bg-teal-700 dark:bg-teal-500 text-white dark:text-zinc-950 flex items-center justify-center shrink-0">
                    <Terminal className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-3">
                    <div className="flex items-center gap-2 text-[12px] text-zinc-500 dark:text-zinc-400">
                      <span className="font-mono font-medium text-zinc-800 dark:text-zinc-200">
                        api.roselle.dev
                      </span>
                      {msg.personaContext && (
                        <span className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800/80 text-[11px]">
                          {PERSONA_CONFIGS[msg.personaContext].shortLabel} lens
                        </span>
                      )}
                      <span>{msg.timestamp}</span>
                    </div>

                    {msg.content ? (
                      <FormattedProse content={msg.content} />
                    ) : (
                      <div className="flex items-center gap-1.5 py-2 text-[13px] text-zinc-500 dark:text-zinc-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-teal-600 dark:bg-teal-400 animate-pulse" />
                        <span className="h-1.5 w-1.5 rounded-full bg-teal-600 dark:bg-teal-400 animate-pulse [animation-delay:150ms]" />
                        <span className="h-1.5 w-1.5 rounded-full bg-teal-600 dark:bg-teal-400 animate-pulse [animation-delay:300ms]" />
                        <span className="ml-1.5">Selecting structured view…</span>
                      </div>
                    )}

                    {/* Adaptive UI Blocks */}
                    {!msg.isStreaming && msg.blocks && msg.blocks.length > 0 && (
                      <AdaptiveBlockRegistry
                        blocks={msg.blocks}
                        showSchemaInspector={settings.showSchemaInspector}
                      />
                    )}

                    {/* Contextual Follow-Up Chips */}
                    {!msg.isStreaming && msg.followUps && msg.followUps.length > 0 && (
                      <div className="pt-2 flex flex-wrap gap-2">
                        {msg.followUps.map((followUp) => (
                          <button
                            key={followUp}
                            type="button"
                            disabled={isStreaming}
                            onClick={() => onSendMessage(followUp)}
                            className="rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141820] px-3 py-1.5 text-[12px] text-zinc-700 dark:text-zinc-300 hover:border-teal-600/60 dark:hover:border-teal-400/60 hover:text-teal-800 dark:hover:text-teal-300 transition-colors disabled:opacity-50"
                          >
                            {followUp}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Bottom-Anchored Composer */}
      <div className="shrink-0 px-4 sm:px-6 pb-4 pt-2 bg-gradient-to-t from-[#FCFCFD] via-[#FCFCFD] to-transparent dark:from-[#0C0E12] dark:via-[#0C0E12]">
        <div className="max-w-[780px] mx-auto">
          <div className="rounded-xl border border-zinc-300/90 dark:border-zinc-700/90 bg-white dark:bg-[#141820] shadow-xs focus-within:border-teal-600 dark:focus-within:border-teal-400 transition-colors">
            <div className="flex items-end gap-2 p-2.5">
              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  e.target.style.height = "auto";
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px`;
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit();
                  }
                }}
                placeholder={`Ask as a ${personaConfig.label.toLowerCase()}… (e.g. "${personaConfig.suggestedPrompts[0].prompt}")`}
                className="flex-1 resize-none bg-transparent px-2 py-1.5 text-[14px] text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none max-h-[140px]"
              />
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!input.trim() || isStreaming}
                aria-label="Send message"
                className="h-8 w-8 rounded-lg bg-teal-700 dark:bg-teal-500 text-white dark:text-zinc-950 flex items-center justify-center hover:bg-teal-800 dark:hover:bg-teal-400 disabled:opacity-35 disabled:cursor-not-allowed transition-colors shrink-0"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="mt-1.5 flex items-center justify-between px-1 text-[11px] text-zinc-400 dark:text-zinc-500">
            <span>Phase 1 interactive mockup — responses use local schema-driven mock data</span>
            <span className="hidden sm:inline font-mono">Enter to send</span>
          </div>
        </div>
      </div>
    </div>
  );
}
