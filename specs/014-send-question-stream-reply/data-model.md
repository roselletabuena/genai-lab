# Data Model: GL-69

- `ChatRequest`: `{message: string (1..1000), persona: 'recruiter'|'developer'|'client', history: {role, content}[]}`.
- `ChatError`: `{kind: 'rate_limited'|'daily_cap'|'http'|'network'|'stream', status?: number, message: string}`; transient, held in `RuntimeChatMessage.error`, never persisted.
- `latestFollowUps`: `{threadId: string, prompts: string[]} | null`; React state only.
- ChatStore (`roselle-chat-store`, version 1) is unchanged.
