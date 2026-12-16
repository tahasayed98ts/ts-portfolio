"use client";

import {
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { yusiCopy, type Side } from "@/content/yusi";
import { chips, greeting } from "@/content/yusi-answers";
import { cn } from "@/lib/cn";
import {
  chatLimits,
  type ChatContext,
  type ChatFallback,
  type ChatMessage,
  type ChatRequest,
  type ChatStatus,
  type PendingQuestion,
} from "@/lib/yusi/chat";
import { track } from "@/lib/track/client";
import { answerById, guidedReply, matchAnswer } from "@/lib/yusi/guided";
import { useConsent } from "@/components/analytics/tracker";
import { RichText } from "./rich-text";
import { YuSiCharacter } from "./yusi-character";

type Props = {
  /** YuSi's side of the screen: the window opens beside him. */
  side: Side;
  /** A question from a tip's "Ask about this", to send as the window opens. */
  question: PendingQuestion | null;
  onQuestionTaken: () => void;
  /** Where the visitor is on the page, sent along with typed questions. */
  getContext: () => ChatContext;
  tipsOn: boolean;
  onToggleTips: () => void;
  onTalking: (talking: boolean) => void;
  onClose: () => void;
};

const storageKey = "yusi:chat";

/** Whether the AI can answer this visitor; asked once per page view. */
let aiStatus: boolean | null = null;

const timeZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
};

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

/* On phones the chat fills the screen. */
const compactQuery = "(width < 40rem)";
const subscribeCompact = (onChange: () => void) => {
  const query = window.matchMedia(compactQuery);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

/** The conversation so far in this tab, without a question left unanswered when the chat closed. */
function restore(): ChatMessage[] {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(storageKey) ?? "null");
    if (Array.isArray(saved)) {
      const messages = saved.filter(
        (m): m is ChatMessage =>
          !!m && (m.role === "user" || m.role === "yusi") && typeof m.text === "string" && m.text.length > 0,
      );
      while (messages.at(-1)?.role === "user") messages.pop();
      if (messages.length) return messages;
    }
  } catch {
    // Storage blocked or the saved chat is unreadable: start over.
  }
  return [{ role: "yusi", text: greeting }];
}

/**
 * YuSi's chat window, Messenger style. Quick questions get YuSi's pre-written answers; typed ones go
 * to /api/chat (Google Gemini) and stream in, or get a pre-written answer when the AI can't reply.
 */
export default function ChatPanel({
  side,
  question,
  onQuestionTaken,
  getContext,
  tipsOn,
  onToggleTips,
  onTalking,
  onClose,
}: Props) {
  const titleId = useId();
  const inputId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const [messages, setMessages] = useState<ChatMessage[]>(restore);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [talking, setTalking] = useState(false);
  const [ai, setAi] = useState<boolean | null>(aiStatus);
  /** Chats are saved only for visitors who allowed recording. */
  const saved = useConsent() === "yes";
  const compact = useSyncExternalStore(
    subscribeCompact,
    () => window.matchMedia(compactQuery).matches,
    () => false,
  );

  const messagesRef = useRef(messages);
  const busyRef = useRef(false);
  const aliveRef = useRef(true);
  const abortRef = useRef<AbortController | null>(null);
  /** Follow new messages unless the visitor has scrolled up to read. */
  const stickRef = useRef(true);
  const talkRef = useRef(0);
  /** The AI's last reply, as it ended, for the visit record. */
  const replyRef = useRef("");

  useEffect(() => {
    messagesRef.current = messages;
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(messages.slice(-30)));
    } catch {
      // Not saved: the chat just won't survive a reload.
    }
  }, [messages]);

  // Keeps the latest message in view.
  useEffect(() => {
    const list = listRef.current;
    if (list && stickRef.current) list.scrollTop = list.scrollHeight;
  }, [messages, busy]);

  // YuSi on the page talks along with the one in the header, and stops when the chat closes.
  useEffect(() => {
    onTalking(talking);
  }, [talking, onTalking]);
  useEffect(() => () => onTalking(false), [onTalking]);

  // Focus moves into the chat as it opens; closing it stops a reply on its way.
  useEffect(() => {
    aliveRef.current = true;
    // On phones the window covers the page, so the keyboard waits until the visitor taps the box.
    if (window.matchMedia(compactQuery).matches) dialogRef.current?.focus({ preventScroll: true });
    else inputRef.current?.focus({ preventScroll: true });
    return () => {
      aliveRef.current = false;
      abortRef.current?.abort();
      window.clearTimeout(talkRef.current);
    };
  }, []);

  // Can the AI answer this visitor? (No key yet, or the EU, UK or Switzerland: pre-written answers.)
  useEffect(() => {
    if (aiStatus !== null) return;
    const controller = new AbortController();
    const zone = timeZone();
    fetch(`/api/chat${zone ? `?tz=${encodeURIComponent(zone)}` : ""}`, { signal: controller.signal, cache: "no-store" })
      .then((response) => (response.ok ? (response.json() as Promise<ChatStatus>) : { ai: false }))
      .then((status) => {
        aiStatus = status.ai;
        setAi(status.ai);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  // On phones, everything behind the chat is out of reach until it closes.
  useEffect(() => {
    if (!compact) return;
    const host = document.getElementById("yusi");
    const others = [...document.body.children].filter((el) => el !== host && !el.hasAttribute("inert"));
    for (const el of others) el.setAttribute("inert", "");
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      for (const el of others) el.removeAttribute("inert");
      root.style.overflow = overflow;
    };
  }, [compact]);

  const takeQuestion = useEffectEvent((pending: PendingQuestion) => {
    onQuestionTaken();
    void send(pending.text, { topic: pending.topic, fallback: pending.fallback, context: pending.context });
  });

  // A question from a tip: sent once the window has opened.
  useEffect(() => {
    if (!question) return;
    const timer = window.setTimeout(() => takeQuestion(question), 280);
    return () => window.clearTimeout(timer);
  }, [question]);

  function talkFor(ms: number) {
    setTalking(true);
    window.clearTimeout(talkRef.current);
    talkRef.current = window.setTimeout(() => setTalking(false), ms);
  }

  async function send(
    text: string,
    extra: { chip?: string; topic?: string; fallback?: string; context?: ChatContext } = {},
  ) {
    const clean = text.trim().slice(0, chatLimits.messageChars);
    if (!clean || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    stickRef.current = true;
    const history: ChatMessage[] = [...messagesRef.current, { role: "user", text: clean }];
    messagesRef.current = history;
    setMessages(history);

    const answered = !extra.chip && ai !== false && (await streamReply(history, extra.context ?? getContext()));
    if (answered) track({ type: "chat", question: clean, answer: replyRef.current, via: "ai" });
    if (!answered && aliveRef.current) {
      const reply = extra.chip
        ? answerById(extra.chip)
        : ((extra.topic ? matchAnswer(extra.topic) : null) ?? extra.fallback ?? guidedReply(clean));
      track({ type: "chat", question: clean, answer: reply, via: "quick" });
      // A moment of "typing", so the answer doesn't snap in.
      await wait(450 + Math.min(700, reply.length * 3));
      if (!aliveRef.current) return;
      setMessages((current) => [...current, { role: "yusi", text: reply }]);
      talkFor(Math.min(2400, 600 + reply.length * 15));
    }
    busyRef.current = false;
    setBusy(false);
  }

  /** Streams Gemini's reply into a new message. False when the AI didn't answer. */
  async function streamReply(history: ChatMessage[], context: ChatContext): Promise<boolean> {
    const controller = new AbortController();
    abortRef.current = controller;
    let text = "";
    let frame = 0;
    // Adds YuSi's bubble with the first words, then grows it, at most once per frame.
    const paint = () => {
      frame = 0;
      const shown = text.trim();
      setMessages((current) =>
        current.length === history.length
          ? [...current, { role: "yusi", text: shown }]
          : [...current.slice(0, -1), { role: "yusi", text: shown }],
      );
    };

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: history.slice(-chatLimits.history),
          context,
          tz: timeZone(),
        } satisfies ChatRequest),
        signal: controller.signal,
      });
      if (!response.ok || !response.body) return false;
      if (response.headers.get("Content-Type")?.includes("application/json")) {
        const { fallback } = (await response.json()) as ChatFallback;
        if (fallback === "offline" || fallback === "region") {
          aiStatus = false;
          setAi(false);
        }
        return false;
      }

      setTalking(true);
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        text += value;
        if (text.trim() && !frame) frame = requestAnimationFrame(paint);
      }
    } catch {
      // The chat closed or the connection dropped: keep whatever arrived.
    } finally {
      setTalking(false);
    }
    cancelAnimationFrame(frame);
    if (!text.trim() || !aliveRef.current) return false;
    paint();
    replyRef.current = text.trim();
    return true;
  }

  function jump(id: string) {
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const go = () => document.getElementById(id)?.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
    if (compact) {
      onClose();
      window.setTimeout(go, 50);
    } else {
      go();
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.trim() || busy) return;
    void send(draft);
    setDraft("");
    if (inputRef.current) inputRef.current.style.height = "";
  }

  function onInputKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  const asked = new Set(messages.filter((m) => m.role === "user").map((m) => m.text));
  const openChips = chips.filter((chip) => !asked.has(chip.label));
  const last = messages.at(-1);
  const typing = busy && last?.role === "user";

  // Messenger groups a sender's messages: rounder outside corners, tighter between bubbles.
  const groups: { role: ChatMessage["role"]; items: { text: string; index: number }[] }[] = [];
  messages.forEach((message, index) => {
    const group = groups.at(-1);
    if (group && group.role === message.role) group.items.push({ text: message.text, index });
    else groups.push({ role: message.role, items: [{ text: message.text, index }] });
  });

  const status = busy ? "Typing…" : ai ? "Active now" : yusiCopy.role;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal={compact || undefined}
      aria-labelledby={titleId}
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          onClose();
        }
      }}
      className={cn(
        "yusi-panel fixed inset-0 z-60 flex flex-col overflow-hidden bg-[#090a14] text-fg outline-none",
        "sm:inset-auto sm:bottom-5 sm:h-[min(600px,calc(100dvh-100px))] sm:w-[min(380px,calc(100vw-140px))] sm:rounded-3xl sm:border sm:border-white/12 sm:bg-[rgb(9_10_20/0.9)] sm:shadow-card sm:backdrop-blur-xl",
        side === "right" ? "origin-bottom-right sm:right-28.5" : "origin-bottom-left sm:left-28.5",
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-[radial-gradient(90%_100%_at_15%_0%,rgb(51_149_255/0.16),transparent_70%)]"
      />

      <header className="relative flex items-center gap-3 border-b border-white/10 px-4 pb-3 pt-[max(12px,env(safe-area-inset-top))] sm:pt-3">
        <Avatar size={40} online talking={talking} />
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="text-[15px] font-semibold leading-5">
            {yusiCopy.name}
          </h2>
          <p className="truncate text-xs leading-4 text-fg-tertiary">{status}</p>
        </div>
        <button
          type="button"
          onClick={onToggleTips}
          aria-pressed={tipsOn}
          title={tipsOn ? "Turn off YuSi’s tips as you point around the page" : "Turn on YuSi’s tips as you point around the page"}
          className={cn(
            "grid size-9 place-items-center rounded-full outline-none transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-accent",
            tipsOn ? "text-[#9ccbff]" : "text-fg-tertiary",
          )}
        >
          <span className="sr-only">Page tips</span>
          <svg viewBox="0 0 24 24" aria-hidden className="size-5 fill-none stroke-current" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3Z" />
            {!tipsOn && <path d="M4 4l16 16" />}
          </svg>
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close chat"
          className="grid size-9 place-items-center rounded-full text-fg-secondary outline-none transition-colors hover:bg-white/10 hover:text-fg focus-visible:ring-2 focus-visible:ring-accent"
        >
          <svg viewBox="0 0 24 24" aria-hidden className="size-5 fill-none stroke-current" strokeWidth="1.8" strokeLinecap="round">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </header>

      <div
        ref={listRef}
        role="log"
        aria-live="polite"
        aria-busy={busy}
        aria-label={`Conversation with ${yusiCopy.name}`}
        onScroll={(event) => {
          const list = event.currentTarget;
          stickRef.current = list.scrollHeight - list.scrollTop - list.clientHeight < 80;
        }}
        className="relative flex flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-3 py-4 scrollbar-thin"
      >
        <div className="flex flex-col items-center px-6 pb-3 pt-2 text-center">
          <Avatar size={72} />
          <p className="mt-3 text-[17px] font-semibold leading-6">{yusiCopy.name}</p>
          <p className="text-[13px] leading-5 text-fg-tertiary">{yusiCopy.role}</p>
          <p className="mt-2 max-w-65 text-[13px] leading-5 text-fg-secondary">
            Ask about Taha’s projects, his stack, or how to work with him.
          </p>
        </div>

        {groups.map((group) =>
          group.role === "yusi" ? (
            <div key={group.items[0].index} className="flex items-end gap-2">
              <Avatar size={28} />
              <div className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
                {group.items.map((item, i) => (
                  <p
                    key={item.index}
                    dir="auto"
                    className={cn(
                      "max-w-[88%] whitespace-pre-line wrap-break-word rounded-[18px] bg-white/8 px-3.5 py-2 text-sm leading-5 text-fg",
                      i > 0 && "rounded-tl-md",
                      i < group.items.length - 1 && "rounded-bl-md",
                    )}
                  >
                    <RichText text={item.text} onJump={jump} />
                  </p>
                ))}
              </div>
            </div>
          ) : (
            <div key={group.items[0].index} className="flex flex-col items-end gap-0.5 pl-10">
              {group.items.map((item, i) => (
                <p
                  key={item.index}
                  dir="auto"
                  className={cn(
                    "max-w-full whitespace-pre-line wrap-break-word rounded-[18px] bg-[linear-gradient(135deg,#3395ff,#7978de)] px-3.5 py-2 text-sm leading-5 text-white",
                    i > 0 && "rounded-tr-md",
                    i < group.items.length - 1 && "rounded-br-md",
                  )}
                >
                  {item.text}
                </p>
              ))}
            </div>
          ),
        )}

        {typing && (
          <div className="flex items-end gap-2">
            <Avatar size={28} />
            <span className="flex gap-1 rounded-[18px] bg-white/8 px-3.5 py-3">
              <span className="sr-only">{yusiCopy.name} is typing</span>
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  aria-hidden
                  className="yusi-typing-dot size-1.5 rounded-full bg-white/75"
                  style={{ animationDelay: `${i * 0.16}s` }}
                />
              ))}
            </span>
          </div>
        )}
      </div>

      <div className="relative border-t border-white/10 px-3 pb-[max(10px,env(safe-area-inset-bottom))] pt-2.5 sm:pb-2.5">
        {!busy && last?.role === "yusi" && openChips.length > 0 && (
          <div className="mb-2.5 flex flex-wrap gap-1.5">
            {openChips.map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => void send(chip.label, { chip: chip.id })}
                className="rounded-full border border-accent/40 bg-accent/10 px-3 py-1.5 text-[13px] leading-4 text-[#cfe4ff] outline-none transition-colors hover:bg-accent/20 focus-visible:ring-2 focus-visible:ring-accent"
              >
                {chip.label}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={submit} className="flex items-end gap-2">
          <label htmlFor={inputId} className="sr-only">
            Message {yusiCopy.name}
          </label>
          <textarea
            ref={inputRef}
            id={inputId}
            rows={1}
            dir="auto"
            value={draft}
            maxLength={chatLimits.messageChars}
            placeholder={`Ask ${yusiCopy.name} about Taha…`}
            onChange={(event) => {
              setDraft(event.target.value);
              const input = event.currentTarget;
              input.style.height = "auto";
              input.style.height = `${Math.min(input.scrollHeight, 120)}px`;
            }}
            onKeyDown={onInputKeyDown}
            className="max-h-30 min-h-10 flex-1 resize-none rounded-[20px] border border-white/10 bg-white/6 px-4 py-2.5 text-sm leading-5 text-fg outline-none placeholder:text-fg-tertiary focus:border-accent/60"
          />
          <button
            type="submit"
            aria-label="Send"
            disabled={!draft.trim() || busy}
            className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-white outline-none transition-[background-color,opacity] hover:bg-accent-strong focus-visible:ring-2 focus-visible:ring-white disabled:opacity-40 disabled:hover:bg-accent"
          >
            <svg viewBox="0 0 24 24" aria-hidden className="size-5 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" />
            </svg>
          </button>
        </form>

        <p className="mt-2 flex min-h-4 justify-between gap-3 px-1 text-[11px] leading-4 text-fg-tertiary">
          <span>
            {ai === true &&
              (saved
                ? "Replies come from Google Gemini and can be wrong. Chats are saved for Taha, and Google may review them, so please don’t share personal info."
                : "Replies come from Google Gemini and can be wrong. Google may review chats, so please don’t share personal info.")}
            {ai === false &&
              `Quick answers from Taha’s site.${saved ? " Chats are saved for Taha." : ""} For anything else, message Taha on WhatsApp.`}
          </span>
          {draft.length > chatLimits.messageChars - 100 && (
            <span className="shrink-0 tabular-nums">
              {draft.length}/{chatLimits.messageChars}
            </span>
          )}
        </p>
      </div>
    </div>
  );
}

/** YuSi's face in a ring of the site's accent colours, optionally with a green "online" dot. */
function Avatar({ size, online, talking }: { size: number; online?: boolean; talking?: boolean }) {
  return (
    <span
      aria-hidden
      data-talking={talking || undefined}
      className="relative inline-block shrink-0 rounded-full bg-[conic-gradient(from_210deg,#59c0d2,#3395ff,#af52de,#59c0d2)] p-0.5"
      style={{ width: size, height: size }}
    >
      <span className="block size-full overflow-hidden rounded-full bg-[radial-gradient(circle_at_50%_35%,#1f3b78_0%,#0c1330_75%)]">
        <YuSiCharacter crop="head" className="size-full" />
      </span>
      {online && (
        <span className="absolute bottom-0 right-0 size-3 rounded-full border-2 border-[#0b0c16] bg-[#31d158]" />
      )}
    </span>
  );
}
