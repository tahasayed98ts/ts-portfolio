"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { siGithub, siWhatsapp } from "simple-icons";
import { IPhone } from "@/components/ui/iphone";
import type { PhoneNotification } from "@/content/site";
import { cn } from "@/lib/cn";

/*
 * The phone in "Let's talk", on its lock screen (coordinates are the 440×956 screen's).
 *
 * It starts on the always-on display: wallpaper dimmed, just the clock. Once the notification
 * area has scrolled into view it wakes up, and the notifications arrive one by one, bottom
 * first, so the last one lands on top. Each notification is a link.
 *
 * The sleeping state is styled with the `asleep:` variant (globals.css). Without JavaScript, with
 * reduced motion, or as soon as a notification gets keyboard focus, the phone is simply awake.
 */

const FIRST_ARRIVAL_MS = 300;
const ARRIVAL_GAP_MS = 1000;
/** Elements that only exist while the screen is on. */
const SCREEN_ON = "transition-opacity duration-700 asleep:opacity-0";

export function LockScreenPhone({
  notifications,
  className,
}: {
  notifications: PhoneNotification[];
  className?: string;
}) {
  const [awake, setAwake] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        setAwake(true);
      },
      // Wake once the whole stack is on screen, clear of the bottom edge.
      { threshold: 0.9, rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  return (
    <div data-phase={awake ? "awake" : "asleep"} className={cn("relative isolate", className)}>
      {/* Light from the screen spilling onto the page */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 -z-10 aspect-square w-[210%] -translate-x-1/2 -translate-y-1/2 transition-opacity duration-[1600ms] ease-out asleep:opacity-30"
        style={{
          background:
            "radial-gradient(closest-side, rgb(255 172 128 / 0.2), rgb(255 128 72 / 0.08) 45%, rgb(121 120 222 / 0.05) 70%, rgb(121 120 222 / 0))",
        }}
      />

      <IPhone statusBarClassName={SCREEN_ON} homeIndicatorClassName={SCREEN_ON}>
        {/* Always-on display: the wallpaper, dimmed */}
        <div aria-hidden className="absolute inset-0 bg-black/70 opacity-0 transition-opacity duration-700 asleep:opacity-100" />

        <LockScreenClock />

        <ul
          ref={listRef}
          aria-label="Ways to reach me"
          onFocus={() => setAwake(true)}
          className="absolute inset-x-[17px] bottom-[128px] flex flex-col gap-2"
        >
          {notifications.map((notification, i) => {
            // Bottom one first.
            const delay = FIRST_ARRIVAL_MS + (notifications.length - 1 - i) * ARRIVAL_GAP_MS;
            return (
              // While a link has focus, arrivals are cancelled so every notification shows at once:
              // the focused one must never sit invisible in its delay. This keys off the same
              // :focus-within as `asleep:`, so both apply in one style change, before React renders.
              <li
                key={notification.href}
                className="origin-top transition-arrive asleep:translate-y-5 asleep:scale-95 asleep:opacity-0 motion-reduce:transition-none [[data-phase]:focus-within_&]:transition-none"
                style={{ transitionDelay: `${delay}ms` }}
              >
                <Notification notification={notification} />
              </li>
            );
          })}
        </ul>

        <div aria-hidden className={cn("absolute inset-x-[46px] bottom-[50px] flex justify-between", SCREEN_ON)}>
          <LockScreenButton path={FLASHLIGHT} />
          <LockScreenButton path={CAMERA} />
        </div>
      </IPhone>
    </div>
  );
}

/* ── Notification ─────────────────────────────────────────────────────────── */

function Notification({ notification }: { notification: PhoneNotification }) {
  const { app, avatar, title, body, href } = notification;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-start gap-3 rounded-[24px] bg-white/[0.13] py-[13px] pl-[13px] pr-[15px] text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_8px_24px_rgb(0_0_0/0.18)] outline-none backdrop-blur-[30px] backdrop-saturate-150 transition-[background-color,translate,scale] duration-200 hover:-translate-y-0.5 hover:bg-white/[0.19] focus-visible:ring-[3px] focus-visible:ring-accent active:scale-[0.98]"
    >
      {avatar ? <ContactPhoto initials={avatar} app={app} /> : <AppIcon app={app} className="size-[38px] rounded-[9px]" />}
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-3">
          <span className="min-w-0 flex-1 truncate text-[15px] font-semibold leading-5">
            <span className="sr-only">{app}: </span>
            {title}
          </span>
          <span aria-hidden className="shrink-0 text-[13px] leading-5 text-white/55">
            now
          </span>
        </span>
        <span className="mt-px line-clamp-2 block text-[15px] leading-5 text-white/90">{body}</span>
      </span>
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

/** LinkedIn's "in" (Bootstrap Icons, MIT: the same glyph as the footer's, without its tile). */
const LINKEDIN_IN =
  "M4.943 13.394V6.169H2.542v7.225zm-1.2-8.212c.837 0 1.358-.554 1.358-1.248-.015-.709-.52-1.248-1.342-1.248S2.4 3.226 2.4 3.934c0 .694.521 1.248 1.327 1.248zm4.908 8.212V9.359c0-.216.016-.432.08-.586.173-.431.568-.878 1.232-.878.869 0 1.216.662 1.216 1.634v3.865h2.401V9.25c0-2.22-1.184-3.252-2.764-3.252-1.274 0-1.845.7-2.165 1.193v.025h-.016l.016-.025V6.169h-2.4c.03.678 0 7.225 0 7.225z";

const APP_ICONS: Record<PhoneNotification["app"], { tile: string; path: string; viewBox: string; size: string }> = {
  WhatsApp: { tile: "linear-gradient(180deg, #5ffc7b, #28d146)", path: siWhatsapp.path, viewBox: "0 0 24 24", size: "66%" },
  LinkedIn: { tile: "#0a66c2", path: LINKEDIN_IN, viewBox: "0 0 16 16", size: "74%" },
  GitHub: { tile: "#000", path: siGithub.path, viewBox: "0 0 24 24", size: "66%" },
};

function AppIcon({ app, className }: { app: PhoneNotification["app"]; className?: string }) {
  const icon = APP_ICONS[app];
  return (
    <span aria-hidden className={cn("grid shrink-0 place-items-center", className)} style={{ background: icon.tile }}>
      <svg viewBox={icon.viewBox} className="fill-white" style={{ width: icon.size, height: icon.size }}>
        <path d={icon.path} />
      </svg>
    </span>
  );
}

/** A contact without a photo: initials on grey, with the app as a badge. */
function ContactPhoto({ initials, app }: { initials: string; app: PhoneNotification["app"] }) {
  return (
    <span aria-hidden className="relative size-[38px] shrink-0">
      <span className="grid size-full place-items-center rounded-full bg-[linear-gradient(180deg,#a5abb8,#858994)] text-[15px] font-semibold text-white [font-family:ui-rounded,var(--font-ios)]">
        {initials}
      </span>
      <AppIcon app={app} className="absolute -bottom-[2px] -right-[3px] size-[17px] rounded-[4.5px] ring-[1.5px] ring-black/25" />
    </span>
  );
}

/* ── Clock ────────────────────────────────────────────────────────────────── */

// The time is read in the browser only: the prerendered HTML can't know it (see Next's
// "blocking-prerender-current-time-client"), so the server snapshot is null. The HTML carries
// Apple's keynote time instead, for visitors without JavaScript; whenever scripts run it stays
// hidden until hydration fills in the visitor's own time.
const STAND_IN = { date: "Tuesday, January 9", time: "9:41" };

function subscribeToClock(onChange: () => void) {
  let timer = 0;
  const schedule = () => {
    timer = window.setTimeout(() => {
      onChange();
      schedule();
    }, 60_000 - (Date.now() % 60_000) + 20);
  };
  const onVisibilityChange = () => {
    if (document.visibilityState === "visible") onChange();
  };
  schedule();
  document.addEventListener("visibilitychange", onVisibilityChange);
  return () => {
    window.clearTimeout(timer);
    document.removeEventListener("visibilitychange", onVisibilityChange);
  };
}
const readMinute = () => Math.floor(Date.now() / 60_000);
const readServerMinute = () => null;

/** "9:41" or "09:41", following the visitor's 12/24-hour preference, without AM/PM. */
function formatTime(date: Date) {
  const { hourCycle } = new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions();
  return new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit", hourCycle })
    .formatToParts(date)
    .filter((part) => part.type !== "dayPeriod")
    .map((part) => part.value)
    .join("")
    .trim();
}

/** "Tuesday, December 8": in English like the page, in the visitor's English variant if any. */
function formatDate(date: Date) {
  const locale = navigator.languages.find((tag) => /^en\b/i.test(tag)) ?? "en-US";
  return new Intl.DateTimeFormat(locale, { weekday: "long", month: "long", day: "numeric" }).format(date);
}

function LockScreenClock() {
  const minute = useSyncExternalStore(subscribeToClock, readMinute, readServerMinute);
  const now = minute === null ? null : new Date(minute * 60_000);
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-x-0 top-[76px] text-center text-white transition-opacity duration-700 asleep:opacity-75",
        !now && "[@media(scripting:enabled)]:invisible",
      )}
    >
      <p className="text-[21px] font-semibold leading-[26px] text-white/80">{now ? formatDate(now) : STAND_IN.date}</p>
      <p className="text-[112px] font-semibold leading-none tracking-[-0.025em]">{now ? formatTime(now) : STAND_IN.time}</p>
    </div>
  );
}

/* ── Flashlight and camera ────────────────────────────────────────────────── */

const FLASHLIGHT =
  "M7.5 2h9a1 1 0 0 1 1 1v2.4c0 .5-.2 1-.5 1.4l-1.8 2.3c-.3.4-.5.9-.5 1.4v10a1.5 1.5 0 0 1-1.5 1.5h-2.4a1.5 1.5 0 0 1-1.5-1.5v-10c0-.5-.2-1-.5-1.4L7 6.8c-.3-.4-.5-.9-.5-1.4V3a1 1 0 0 1 1-1ZM12 12.8a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4Z";
const CAMERA =
  "M9.3 4h5.4c.5 0 .9.2 1.2.6L17 6h2a2.5 2.5 0 0 1 2.5 2.5v9A2.5 2.5 0 0 1 19 20H5a2.5 2.5 0 0 1-2.5-2.5v-9A2.5 2.5 0 0 1 5 6h2l1.1-1.4c.3-.4.7-.6 1.2-.6ZM12 9.4a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2Z";

function LockScreenButton({ path }: { path: string }) {
  return (
    <span className="grid size-[50px] place-items-center rounded-full bg-white/[0.14] shadow-[inset_0_1px_0_rgb(255_255_255/0.16)] backdrop-blur-xl">
      <svg viewBox="0 0 24 24" className="size-[22px] fill-white">
        <path d={path} fillRule="evenodd" />
      </svg>
    </span>
  );
}
