import { dashboardTimeZone } from "@/lib/track/db";

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

export function countryName(code: string | null | undefined) {
  if (!code || code === "??" || code === "Unknown") return "Unknown";
  try {
    return regionNames.of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
}

export function flag(code: string | null | undefined) {
  if (!code || !/^[A-Za-z]{2}$/.test(code)) return "🌐";
  return String.fromCodePoint(...[...code.toUpperCase()].map((c) => 0x1f1a5 + c.charCodeAt(0)));
}

export function duration(seconds: number) {
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${String(s % 60).padStart(2, "0")}s`;
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;
}

export function when(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: dashboardTimeZone(),
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function fullDate(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: dashboardTimeZone(),
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    timeZoneName: "short",
  }).format(date);
}

export const deviceLabel: Record<string, string> = { phone: "Phone", tablet: "Tablet", computer: "Computer" };

export const contactLabel: Record<string, string> = {
  whatsapp: "WhatsApp",
  email: "Email",
  linkedin: "LinkedIn",
  github: "GitHub",
  resume: "Résumé",
  project: "Project",
  nav: "On-page link",
  link: "Link",
};

export const sectionLabel: Record<string, string> = {
  top: "Intro",
  overview: "Overview",
  craft: "Craft",
  stack: "Stack",
  projects: "Projects",
  work: "Work",
  contact: "Let’s talk",
  footer: "Footer",
};

/** The site's sections in page order, for the reach chart. */
export const sectionOrder = ["top", "overview", "craft", "stack", "projects", "work", "contact"];

export function place(visit: { city: string | null; region: string | null; country: string | null }) {
  const parts = [visit.city, countryName(visit.country)].filter((part) => part && part !== "Unknown");
  return parts.length ? parts.join(", ") : "Unknown";
}

export function system(visit: { os: string | null; os_version: string | null }) {
  return [visit.os, visit.os_version].filter(Boolean).join(" ") || "Unknown";
}

export function browserName(visit: { browser: string | null; browser_version: string | null }) {
  return [visit.browser, visit.browser_version].filter(Boolean).join(" ") || "Unknown";
}

/** YuSi's replies use [text](link) and **bold**; the dashboard shows them as plain text. */
export function plainReply(text: string | null | undefined) {
  return (text ?? "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\*\*([^*]+)\*\*/g, "$1");
}
