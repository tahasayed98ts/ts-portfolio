"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { getConsent, isOwnerBrowser, setConsent, startTracking, subscribeConsent, type Consent } from "@/lib/track/client";

/** The visitor's choice; "unknown" while rendering on the server. */
export function useConsent(): Consent | "unknown" {
  return useSyncExternalStore(subscribeConsent, getConsent, () => "unknown");
}

/**
 * Starts the visit tracker and asks the visitor, once, whether the visit may be recorded.
 * Both answers are equally easy; the choice can be changed from the footer or the privacy page.
 */
export function Tracker() {
  const consent = useConsent();
  const [owner, setOwner] = useState(true);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    startTracking();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the cookie is only readable in the browser
    setOwner(isOwnerBrowser());
    // Lets the page settle before the prompt slides in.
    const timer = window.setTimeout(() => setShown(true), 1200);
    return () => window.clearTimeout(timer);
  }, []);

  if (consent !== null || owner || !shown) return null;

  return (
    <div
      role="region"
      aria-label="Privacy choice"
      className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-105 animate-fade-in rounded-2xl border border-line bg-surface p-4 text-sm leading-5 text-fg shadow-card backdrop-blur-xl sm:left-5 sm:right-auto sm:bottom-5 sm:mx-0"
    >
      <p className="font-medium">Can I record your visit?</p>
      <p className="mt-1 text-[13px] leading-5 text-fg-secondary">
        It helps me see what people look at on this site: the sections you reach, the links you click and
        your chats with YuSi, along with your IP address, rough location and device. Nothing is sold or
        shared. If you say no, your visit is only counted, anonymously.{" "}
        <Link href="/privacy" className="text-fg underline underline-offset-2 hover:text-accent">
          Privacy
        </Link>
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setConsent("no")}
          className="rounded-full border border-line bg-white/6 px-4 py-2 text-[13px] font-medium outline-none transition-colors hover:bg-white/12 focus-visible:ring-2 focus-visible:ring-accent"
        >
          No, thanks
        </button>
        <button
          type="button"
          onClick={() => setConsent("yes")}
          className="rounded-full border border-line bg-white/6 px-4 py-2 text-[13px] font-medium outline-none transition-colors hover:bg-white/12 focus-visible:ring-2 focus-visible:ring-accent"
        >
          Yes, that’s fine
        </button>
      </div>
    </div>
  );
}

/** "Privacy choices": clears the answer, so the prompt comes back. */
export function PrivacyChoicesButton({ className }: { className?: string }) {
  return (
    <button type="button" onClick={() => setConsent(null)} className={className}>
      Privacy choices
    </button>
  );
}
