"use client";

import dynamic from "next/dynamic";
import { startTransition, useEffect, useEffectEvent, useRef, useState, type CSSProperties } from "react";
import { yusiCopy, yusiSections, type Side } from "@/content/yusi";
import type { ChatContext, PendingQuestion } from "@/lib/yusi/chat";
import { chooseSpot, type Spot } from "@/lib/yusi/placement";
import { elementTip, sectionOf, sectionTip, type ResolvedTip } from "@/lib/yusi/tips";
import { YuSiCharacter } from "./yusi-character";

/* The chat window loads when the visitor shows interest (hovering or focusing YuSi). */
const loadChat = () => import("./chat-panel");
const ChatPanel = dynamic(loadChat);

/** What YuSi is saying: about the thing pointed at, the section, hello, or a short note. */
type Said = {
  key: string;
  kind: "element" | "section" | "hello" | "note";
  text: string;
  /** The section it's in, and the name of what it's about. */
  where?: string;
  label?: string;
  /** The question "Ask about this" sends to the chat. */
  ask?: string;
};

const fromTip = (tip: ResolvedTip, kind: "element" | "section"): Said => ({
  key: tip.key,
  kind,
  text: tip.tip,
  where: tip.where,
  label: tip.label,
  ask: tip.ask,
});

const matches = (query: string) => window.matchMedia(query).matches;
const finePointer = () => matches("(hover: hover) and (pointer: fine)");
const reducedMotion = () => matches("(prefers-reduced-motion: reduce)");

function load(area: "localStorage" | "sessionStorage", key: string) {
  try {
    return window[area].getItem(key);
  } catch {
    return null;
  }
}

function save(area: "localStorage" | "sessionStorage", key: string, value: string) {
  try {
    window[area].setItem(key, value);
  } catch {
    // Storage blocked: YuSi just won't remember it.
  }
}

/** Long enough to read, at most 9 seconds. */
const readingTime = (text: string) => Math.min(9000, 2600 + text.length * 45);

/**
 * YuSi, the site guide. He floats at the edge of the screen, swims to whichever side covers the
 * least as you scroll, says what you're pointing at (or, on touch screens, which section you've
 * reached), and opens a Messenger-style chat when clicked.
 */
export function YuSi() {
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const [spot, setSpot] = useState<Spot | null>(null);
  const [ready, setReady] = useState(false);
  const [instant, setInstant] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [said, setSaid] = useState<Said | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [waving, setWaving] = useState(false);
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState<PendingQuestion | null>(null);
  const [chatTalking, setChatTalking] = useState(false);
  const [tipsOn, setTipsOn] = useState(true);

  // Shared by the listeners; never read while rendering.
  const startedRef = useRef(false);
  const enteringRef = useRef(false);
  const travellingRef = useRef(false);
  const hoveringRef = useRef(false);
  const spotRef = useRef<Spot | null>(null);
  const sectionRef = useRef<string | null>(null);
  /** The name of the last thing pointed at, for "what is this?" questions in the chat. */
  const pointedRef = useRef<string | undefined>(undefined);
  /** The tip waiting for the pointer to rest. */
  const pendingRef = useRef("");
  const seenRef = useRef<Set<string>>(new Set());
  const shownAtRef = useRef<Map<string, number>>(new Map());
  const closedRef = useRef(0);
  const timers = useRef({ travel: 0, hide: 0, dwell: 0, intro: 0, speak: 0, wave: 0, fade: 0 });

  /* ── Small actions, used by the listeners and the buttons ─────────────── */

  function lean(degrees: number) {
    rootRef.current?.style.setProperty("--yusi-tilt", `${degrees.toFixed(1)}deg`);
  }

  function setMotion(state: "idle" | "swimming") {
    if (rootRef.current) rootRef.current.dataset.state = state;
  }

  function keep() {
    window.clearTimeout(timers.current.hide);
  }

  function hideSoon(ms: number) {
    keep();
    timers.current.hide = window.setTimeout(() => setSaid(null), ms);
  }

  /** Shows a tip (ms 0: until the pointer moves on) and moves his mouth for a moment. */
  function say(next: Said, ms = readingTime(next.text)) {
    keep();
    setSaid(next);
    shownAtRef.current.set(next.key, Date.now());
    if (ms) hideSoon(ms);
    setSpeaking(true);
    window.clearTimeout(timers.current.speak);
    timers.current.speak = window.setTimeout(() => setSpeaking(false), Math.min(2200, 500 + next.text.length * 14));
  }

  function wave() {
    setWaving(true);
    window.clearTimeout(timers.current.wave);
    timers.current.wave = window.setTimeout(() => setWaving(false), 1800);
  }

  const recently = (key: string) => Date.now() - (shownAtRef.current.get(key) ?? 0) < 45_000;

  /* ── Where he floats ──────────────────────────────────────────────────── */

  const arrive = useEffectEvent(() => {
    travellingRef.current = false;
    setMotion("idle");
    lean(0);
    if (!enteringRef.current) return;
    enteringRef.current = false;
    wave();
    if (tipsOn) say({ key: "hello", kind: "hello", text: finePointer() ? yusiCopy.hello : yusiCopy.helloTouch }, 8000);
  });

  const moveTo = useEffectEvent((next: Spot) => {
    const from = spotRef.current;
    spotRef.current = next;
    if (from && reducedMotion()) {
      // No swimming: he fades out here and back in there.
      setHidden(true);
      window.clearTimeout(timers.current.fade);
      timers.current.fade = window.setTimeout(() => {
        setSpot(next);
        setHidden(false);
      }, 220);
      return;
    }
    if (from || enteringRef.current) {
      // Swims there, leaning the way he's going.
      const dx = next.x - (from?.x ?? document.documentElement.clientWidth + 24);
      const dy = next.y - (from?.y ?? next.y);
      lean(Math.abs(dx) > 8 ? Math.sign(dx) * 14 : Math.sign(dy) * 4);
      setMotion("swimming");
      travellingRef.current = true;
      window.clearTimeout(timers.current.travel);
      timers.current.travel = window.setTimeout(arrive, 1250);
    }
    setSpot(next);
  });

  /** Moves him to the clearest spot. Not while the pointer is on him, unless `force`d. */
  const place = useEffectEvent((force = false) => {
    const root = rootRef.current;
    if (!root || !startedRef.current || (hoveringRef.current && !force)) return;
    const current = spotRef.current;
    const next = chooseSpot({
      width: root.offsetWidth,
      height: root.offsetHeight,
      preferred: (sectionRef.current && yusiSections[sectionRef.current]?.side) || "right",
      current,
      lock: open ? (current?.side ?? "right") : undefined,
      ignore: root.parentElement ?? root,
    });
    if (current?.key === next.key && Math.abs(current.x - next.x) < 2 && Math.abs(current.y - next.y) < 2) return;
    moveTo(next);
  });

  const start = useEffectEvent(() => {
    startedRef.current = true;
    const on = load("localStorage", "yusi:tips") !== "off";
    setTipsOn(on);
    try {
      seenRef.current = new Set(JSON.parse(load("sessionStorage", "yusi:seen") ?? "[]"));
    } catch {
      // Unreadable: every section gets its tip again.
    }
    const greeted = load("sessionStorage", "yusi:greeted") === "1";
    save("sessionStorage", "yusi:greeted", "1");

    if (greeted || reducedMotion()) {
      // He's simply there.
      setInstant(true);
      place(true);
      setReady(true);
      timers.current.fade = window.setTimeout(() => setInstant(false), 450);
      if (!greeted && on) {
        wave();
        say({ key: "hello", kind: "hello", text: finePointer() ? yusiCopy.hello : yusiCopy.helloTouch }, 8000);
      }
    } else {
      // First visit this session: he swims in from the right and waves hello.
      enteringRef.current = true;
      setReady(true);
      place(true);
    }
  });

  // He shows up once the intro has started playing.
  useEffect(() => {
    const timer = window.setTimeout(start, 900);
    return () => window.clearTimeout(timer);
  }, []);

  // Opening the chat sends him to the bottom of his side, beside it; closing it frees him again.
  useEffect(() => {
    const frame = requestAnimationFrame(() => place(true));
    return () => cancelAnimationFrame(frame);
  }, [open]);

  /* ── Scrolling: he leans into it, then picks a spot when it stops ─────── */

  const scrolled = useEffectEvent((velocity: number) => {
    if (!startedRef.current || travellingRef.current) return;
    const face = spotRef.current?.side === "left" ? -1 : 1;
    lean(Math.max(-8, Math.min(8, -velocity * 3)) * face);
    setMotion("swimming");
  });

  const settled = useEffectEvent(() => {
    if (!travellingRef.current) {
      lean(0);
      setMotion("idle");
    }
    place();
  });

  useEffect(() => {
    let lastY = window.scrollY;
    let lastTime = performance.now();
    let idle = 0;
    const onScroll = () => {
      const now = performance.now();
      scrolled((window.scrollY - lastY) / Math.max(8, now - lastTime));
      lastY = window.scrollY;
      lastTime = now;
      window.clearTimeout(idle);
      idle = window.setTimeout(settled, 180);
    };
    const onResize = () => {
      window.clearTimeout(idle);
      idle = window.setTimeout(settled, 200);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.clearTimeout(idle);
    };
  }, []);

  /* ── Sections: which one is in the middle of the screen ───────────────── */

  const introduce = useEffectEvent((id: string) => {
    if (sectionRef.current !== id || !tipsOn || open || !startedRef.current || enteringRef.current) return;
    // Don't talk over a tip about the thing under the pointer; anything else can make way.
    if (said?.kind === "element") return;
    const tip = sectionTip(id);
    if (!tip) return;
    seenRef.current.add(id);
    save("sessionStorage", "yusi:seen", JSON.stringify([...seenRef.current]));
    say(fromTip(tip, "section"));
  });

  const enterSection = useEffectEvent((id: string) => {
    if (sectionRef.current === id) return;
    sectionRef.current = id;
    window.clearTimeout(timers.current.intro);
    // The first time in each section this visit, he says where you are (the hello covers the intro).
    if (id !== "top" && !seenRef.current.has(id)) {
      timers.current.intro = window.setTimeout(() => introduce(id), 1400);
    }
  });

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) enterSection(entry.target.id || entry.target.tagName.toLowerCase());
        }
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    for (const element of document.querySelectorAll("main > section[id], footer")) observer.observe(element);
    return () => observer.disconnect();
  }, []);

  /* ── Pointing and focus: tips about what's under the pointer ──────────── */

  const pointerOver = useEffectEvent((event: PointerEvent) => {
    const target = event.target;
    if (event.pointerType === "touch" || !(target instanceof Element) || target.closest("#yusi")) return;
    const found = elementTip(target);
    pointedRef.current = found?.label;
    if (!tipsOn || open || !startedRef.current || enteringRef.current || !finePointer()) return;

    if (found) {
      if (said?.key === found.key) return keep();
      if (pendingRef.current === found.key) return;
      window.clearTimeout(timers.current.dwell);
      pendingRef.current = found.key;
      timers.current.dwell = window.setTimeout(() => {
        pendingRef.current = "";
        say(fromTip(found, "element"), 0);
      }, 350);
      return;
    }

    // On the page itself: a tip about something fades, and the section's own comes after a rest.
    if (said?.kind === "element") hideSoon(2500);
    const section = sectionOf(target);
    const key = section ? `section:${section.id}` : "";
    if (pendingRef.current === key) return;
    window.clearTimeout(timers.current.dwell);
    pendingRef.current = key;
    if (!section || said?.key === key || recently(key)) return;
    timers.current.dwell = window.setTimeout(() => {
      pendingRef.current = "";
      const tip = sectionTip(section.id);
      if (tip) say(fromTip(tip, "section"));
    }, 1500);
  });

  const pointerLeft = useEffectEvent(() => {
    window.clearTimeout(timers.current.dwell);
    pendingRef.current = "";
    if (said?.kind === "element" || said?.kind === "section") hideSoon(1500);
  });

  const focused = useEffectEvent((event: FocusEvent) => {
    const target = event.target;
    if (!(target instanceof Element) || target.closest("#yusi") || !target.matches(":focus-visible")) return;
    if (!tipsOn || open || !startedRef.current || enteringRef.current) return;
    const found = elementTip(target);
    if (found) say(fromTip(found, "element"));
  });

  const blurred = useEffectEvent(() => {
    if (said?.kind === "element") hideSoon(1500);
  });

  useEffect(() => {
    // His eyes follow the pointer, updated at most once a frame.
    let frame = 0;
    let x = 0;
    let y = 0;
    const look = () => {
      frame = 0;
      const root = rootRef.current;
      if (!root) return;
      const face = spotRef.current?.side === "left" ? -1 : 1;
      const box = root.getBoundingClientRect();
      const dx = x - (box.left + box.width * (face === 1 ? 0.46 : 0.54));
      const dy = y - (box.top + box.height * 0.33);
      const distance = Math.hypot(dx, dy) || 1;
      const reach = Math.min(1, distance / 140);
      root.style.setProperty("--look-x", ((dx / distance) * 1.4 * reach * face).toFixed(2));
      root.style.setProperty("--look-y", ((dy / distance) * 1.2 * reach).toFixed(2));
    };
    const onMove = (event: PointerEvent) => {
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = requestAnimationFrame(look);
    };
    const onOver = (event: PointerEvent) => pointerOver(event);
    const onOut = (event: PointerEvent) => {
      if (!event.relatedTarget) pointerLeft();
    };
    const onFocusIn = (event: FocusEvent) => focused(event);
    const onFocusOut = () => blurred();

    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerover", onOver, { passive: true });
    document.addEventListener("pointerout", onOut, { passive: true });
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    return () => {
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointerout", onOut);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
      cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const timer of Object.values(pending)) window.clearTimeout(timer);
    };
  }, []);

  /* ── Buttons ──────────────────────────────────────────────────────────── */

  function openChat(pending: PendingQuestion | null = null) {
    window.clearTimeout(timers.current.dwell);
    pendingRef.current = "";
    keep();
    setSaid(null);
    setQuestion(pending);
    startTransition(() => setOpen(true));
  }

  function closeChat() {
    setOpen(false);
    setQuestion(null);
    setChatTalking(false);
    buttonRef.current?.focus({ preventScroll: true });
  }

  function askAbout(tip: Said) {
    openChat({
      text: tip.ask ?? `Tell me about ${tip.label}.`,
      topic: tip.label ?? tip.where ?? "",
      fallback: tip.text,
      context: { section: tip.where, element: tip.kind === "element" ? tip.label : undefined },
    });
  }

  /** Closes a tip. After three, he takes the hint and stops giving them. */
  function dismiss() {
    keep();
    setSaid(null);
    closedRef.current += 1;
    if (closedRef.current < 3 || !tipsOn) return;
    setTipsOn(false);
    save("localStorage", "yusi:tips", "off");
    timers.current.speak = window.setTimeout(() => say({ key: "muted", kind: "note", text: yusiCopy.muted }), 300);
  }

  function toggleTips() {
    const next = !tipsOn;
    setTipsOn(next);
    closedRef.current = 0;
    save("localStorage", "yusi:tips", next ? "on" : "off");
  }

  /** Where the visitor is, sent with typed questions so YuSi can answer "what's this?". */
  function getContext(): ChatContext {
    const id = sectionRef.current;
    return { section: id ? yusiSections[id]?.label : undefined, element: pointedRef.current };
  }

  const side: Side = spot?.side ?? "right";
  const style = {
    "--yusi-face": side === "left" ? -1 : 1,
    ...(spot && { "--yusi-x": `${spot.x}px`, "--yusi-y": `${spot.y}px` }),
  } as CSSProperties;

  return (
    <div id="yusi">
      <div
        ref={rootRef}
        className="yusi-root"
        style={style}
        data-side={side}
        data-tucked={spot?.tucked || undefined}
        data-ready={ready || undefined}
        data-instant={instant || undefined}
        data-hidden={hidden || undefined}
        data-open={open || undefined}
        data-wave={waving || undefined}
        data-talking={speaking || chatTalking || undefined}
      >
        {said && (
          // The same information is on the page itself, so screen readers skip the bubble.
          <div
            className="yusi-tip"
            aria-hidden
            onPointerEnter={() => {
              hoveringRef.current = true;
              keep();
            }}
            onPointerLeave={() => {
              hoveringRef.current = false;
              hideSoon(1500);
            }}
          >
            {(said.kind === "element" || said.kind === "section") && (
              <p className="flex items-center gap-1 text-[11px] font-medium uppercase leading-4 tracking-[0.08em] text-[#9ccbff]">
                <svg viewBox="0 0 24 24" aria-hidden className="size-3 shrink-0 fill-current">
                  <path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.6A2.6 2.6 0 1 1 12 6.4a2.6 2.6 0 0 1 0 5.2Z" />
                </svg>
                {said.kind === "section" ? "You’re in" : said.where}
              </p>
            )}
            {said.label && <p className="mt-0.5 font-semibold leading-5 text-fg">{said.label}</p>}
            <p className={said.label ? "mt-0.5 text-fg-secondary" : "text-fg"}>{said.text}</p>
            {said.kind !== "note" && (
              <button
                type="button"
                tabIndex={-1}
                onClick={() => (said.kind === "hello" ? openChat() : askAbout(said))}
                className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-accent/15 px-2.5 py-1 text-xs font-medium text-[#cfe4ff] transition-colors hover:bg-accent/25"
              >
                <svg viewBox="0 0 24 24" aria-hidden className="size-3.5 fill-none stroke-current" strokeWidth="2" strokeLinejoin="round">
                  <path d="M20.5 11.5a8 8 0 0 1-11.7 7.1L4 20l1.3-4.4a8 8 0 1 1 15.2-4.1Z" />
                </svg>
                {said.kind === "hello" ? "Chat with me" : "Ask about this"}
              </button>
            )}
            <button
              type="button"
              tabIndex={-1}
              onClick={dismiss}
              className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full text-fg-tertiary transition-colors hover:bg-white/10 hover:text-fg"
            >
              <svg viewBox="0 0 24 24" aria-hidden className="size-3.5 fill-none stroke-current" strokeWidth="2" strokeLinecap="round">
                <path d="M7 7l10 10M17 7 7 17" />
              </svg>
            </button>
          </div>
        )}

        <button
          ref={buttonRef}
          type="button"
          className="yusi-button"
          aria-label={yusiCopy.button}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => (open ? closeChat() : openChat())}
          onPointerEnter={() => {
            hoveringRef.current = true;
            void loadChat();
            if (!said && !open && !waving) wave();
          }}
          onPointerLeave={() => {
            hoveringRef.current = false;
          }}
          onFocus={() => void loadChat()}
        >
          <span className="yusi-tilt">
            <span className="yusi-bob">
              <span className="yusi-flip">
                <YuSiCharacter />
              </span>
            </span>
          </span>
        </button>
      </div>

      {open && (
        <ChatPanel
          side={side}
          question={question}
          onQuestionTaken={() => setQuestion(null)}
          getContext={getContext}
          tipsOn={tipsOn}
          onToggleTips={toggleTips}
          onTalking={setChatTalking}
          onClose={closeChat}
        />
      )}
    </div>
  );
}
