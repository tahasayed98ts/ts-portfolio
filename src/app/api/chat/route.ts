import { GoogleGenAI } from "@google/genai";
import { chatLimits, type ChatContext, type ChatFallback, type ChatMessage, type ChatStatus } from "@/lib/yusi/chat";
import { allowRequest, visitorKey } from "@/lib/yusi/limits";
import { systemInstruction } from "@/lib/yusi/prompt";
import { isRestrictedRegion } from "@/lib/yusi/region";

/**
 * YuSi's chat, answered by Gemini on the free tier.
 *
 * GET tells the chat window whether the AI can answer this visitor. POST streams a reply as plain
 * text, or returns a ChatFallback as JSON when the AI can't answer, and the window answers from
 * YuSi's pre-written replies instead.
 *
 * Environment: GEMINI_API_KEY (from Google AI Studio). Optional: GEMINI_MODEL, YUSI_DAILY_LIMIT.
 */

/** Free on the Gemini API's free tier, stable, and Google's fastest model. */
const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
/** "minimal" is the fastest, but Flash-Lite models are the only ones that offer it. */
const thinkingLevel = model.includes("lite") ? "minimal" : "low";

let client: GoogleGenAI | undefined;
const gemini = () => (client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }));

const noStore = { "Cache-Control": "no-store" };
const fallback = (reason: ChatFallback["fallback"]) =>
  Response.json({ fallback: reason } satisfies ChatFallback, { headers: noStore });

function country(headers: Headers) {
  return headers.get("x-vercel-ip-country") ?? headers.get("cf-ipcountry");
}

export async function GET(request: Request) {
  const tz = new URL(request.url).searchParams.get("tz");
  const ai = Boolean(process.env.GEMINI_API_KEY) && !isRestrictedRegion(country(request.headers), tz);
  return Response.json({ ai } satisfies ChatStatus, { headers: noStore });
}

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const parsed = parse(body);
  if (!parsed) return Response.json({ error: "Bad request" }, { status: 400 });

  if (!process.env.GEMINI_API_KEY) return fallback("offline");
  if (isRestrictedRegion(country(request.headers), parsed.tz)) return fallback("region");
  if (!allowRequest(visitorKey(request.headers))) return fallback("busy");

  // Stops Gemini as soon as the visitor closes the chat or leaves the page.
  const upstream = new AbortController();
  request.signal.addEventListener("abort", () => upstream.abort());

  let stream;
  try {
    stream = await gemini().interactions.create(
      {
        model,
        system_instruction: systemInstruction,
        input: toSteps(parsed.messages, parsed.context),
        stream: true,
        // Nothing to keep on Google's side: the chat window sends the history each time.
        store: false,
        generation_config: { max_output_tokens: 700, thinking_level: thinkingLevel },
      },
      { signal: upstream.signal, timeout: 20_000, maxRetries: 1 },
    );
  } catch (error) {
    const status = (error as { status?: unknown }).status;
    if (status !== 429) console.error("YuSi: Gemini request failed", error);
    return fallback(status === 429 ? "busy" : "error");
  }

  const encoder = new TextEncoder();
  const reply = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const event of stream) {
          if (event.event_type === "step.delta" && event.delta.type === "text") {
            controller.enqueue(encoder.encode(event.delta.text));
          } else if (event.event_type === "error") {
            break;
          }
        }
      } catch {
        // The connection dropped mid-reply: end with what has arrived.
      }
      controller.close();
    },
    cancel() {
      upstream.abort();
    },
  });

  return new Response(reply, {
    headers: { ...noStore, "Content-Type": "text/plain; charset=utf-8", "X-Accel-Buffering": "no" },
  });
}

/** Checks the request and trims it to what the AI needs. */
function parse(body: unknown): { messages: ChatMessage[]; context?: ChatContext; tz?: string } | null {
  if (!body || typeof body !== "object") return null;
  const { messages, context, tz } = body as Record<string, unknown>;
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > 50) return null;

  const clean: ChatMessage[] = [];
  for (const message of messages.slice(-chatLimits.history)) {
    if (!message || typeof message !== "object") return null;
    const { role, text } = message as Record<string, unknown>;
    if ((role !== "user" && role !== "yusi") || typeof text !== "string") return null;
    const limit = role === "user" ? chatLimits.messageChars : 1_200;
    const trimmed = text.trim().slice(0, limit);
    if (trimmed) clean.push({ role, text: trimmed });
  }
  if (clean.at(-1)?.role !== "user") return null;

  const where = context && typeof context === "object" ? (context as Record<string, unknown>) : {};
  const label = (value: unknown) => (typeof value === "string" ? value.slice(0, 80) : undefined);
  return {
    messages: clean,
    context: { section: label(where.section), element: label(where.element) },
    tz: typeof tz === "string" ? tz.slice(0, 64) : undefined,
  };
}

/** The conversation as Interactions API steps, with the visitor's place on the page noted. */
function toSteps(messages: ChatMessage[], context?: ChatContext) {
  // The history may open with YuSi's greeting; the AI's input has to start with the visitor.
  const turns = messages.slice(messages.findIndex((m) => m.role === "user"));
  const where = [
    context?.section && `viewing the ${context.section} section`,
    context?.element && `pointing at ${context.element}`,
  ].filter(Boolean);
  const note = `[Visitor is ${where.length ? where.join(", ") : "on the page"}]`;

  return turns.map((message, i) => {
    const text = i === turns.length - 1 ? `${note}\n${message.text}` : message.text;
    const content = [{ type: "text" as const, text }];
    return message.role === "user"
      ? { type: "user_input" as const, content }
      : { type: "model_output" as const, content };
  });
}
