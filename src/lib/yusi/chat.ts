/** What the chat window and /api/chat send each other. */

export type ChatRole = "user" | "yusi";
export type ChatMessage = { role: ChatRole; text: string };

/** Where the visitor is on the page when they ask, so YuSi can answer "what is this?". */
export type ChatContext = { section?: string; element?: string };

export type ChatRequest = { messages: ChatMessage[]; context?: ChatContext; tz?: string };

/**
 * A question to send as the chat opens, from a tip's "Ask YuSi" button. Without the AI, YuSi
 * answers from his pre-written replies about `topic` (what the tip was about), else with `fallback`
 * (the tip itself).
 */
export type PendingQuestion = { text: string; topic: string; fallback: string; context: ChatContext };

/**
 * When the AI can't answer, /api/chat replies with JSON instead of a text stream, and the chat
 * window answers from YuSi's pre-written replies:
 * - offline: no Gemini key is set on the server
 * - region: the visitor is in the EEA, Switzerland or the UK (the free tier can't serve them)
 * - busy: a rate limit was hit (ours or Google's)
 * - error: anything else went wrong
 */
export type ChatFallback = { fallback: "offline" | "region" | "busy" | "error" };

export type ChatStatus = { ai: boolean };

export const chatLimits = {
  /** Longest message a visitor can send. */
  messageChars: 500,
  /** How many recent messages go to the AI with each question. */
  history: 10,
} as const;
