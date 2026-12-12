import type { ReactNode } from "react";
import { contact, profile, projectsSection } from "@/content/site";
import { yusiSections } from "@/content/yusi";

/** Sections a reply may link to (#projects…). The header and footer have no anchor. */
const sections = new Set(Object.keys(yusiSections).filter((id) => id !== "header" && id !== "footer"));

/** Pages a reply may link to: the live projects' sites and Taha's own profiles. */
const origins = new Set(projectsSection.projects.map((project) => new URL(project.href).origin));
const pages = [contact.github.href, contact.linkedin.href, contact.whatsapp.href].map((href) => {
  const url = new URL(href);
  return `${url.origin}${url.pathname.replace(/\/$/, "")}`;
});

type Target = { kind: "section"; id: string } | { kind: "mail" } | { kind: "page"; href: string };

/** Where a link in a reply may go, or null for anywhere else (it then shows as plain text). */
function check(raw: string): Target | null {
  if (raw.startsWith("#")) return sections.has(raw.slice(1)) ? { kind: "section", id: raw.slice(1) } : null;
  if (raw.startsWith("mailto:")) {
    return raw.slice(7).split("?")[0].toLowerCase() === profile.email.toLowerCase() ? { kind: "mail" } : null;
  }
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  const page = `${url.origin}${url.pathname.replace(/\/$/, "")}`;
  const allowed = origins.has(url.origin) || pages.some((p) => page === p || page.startsWith(`${p}/`));
  return allowed ? { kind: "page", href: url.href } : null;
}

const digits = (text: string) => text.replace(/\D/g, "");

/** Taha's email or WhatsApp number written out in a reply: links too, so they can be tapped. */
function own(email: string | undefined, phone: string | undefined): Target | null {
  if (email) return email.toLowerCase() === profile.email.toLowerCase() ? { kind: "mail" } : null;
  if (phone && digits(phone) === digits(contact.whatsapp.number)) return { kind: "page", href: contact.whatsapp.href };
  return null;
}

/**
 * [label](link), **bold**, bare https links, email addresses, and phone numbers (by then their
 * spaces are no-break spaces, which [^\S\n] matches along with plain ones).
 */
const pattern =
  /\[([^\]\n]{1,120})\]\(([^()\s]{1,500})\)|\*\*([^*\n]{1,200})\*\*|(https:\/\/[^\s<>()]+[^\s<>().,!?;:'"’])|([\w.+-]+@[\w-]+(?:\.[\w-]+)+)|(\+\d(?:\d|[^\S\n]){6,}\d)/g;

/** Phone numbers ("+20 10 4380 2036") stay on one line: their spaces become no-break spaces. */
const phones = /\+\d[\d ]{6,}\d/g;
const noBreakSpace = String.fromCharCode(160);

const linkClass =
  "font-medium text-[#9ccbff] underline decoration-[#9ccbff]/40 underline-offset-2 hover:decoration-[#9ccbff] focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-accent";

/**
 * A chat message: plain text with a little markdown. Links only go to the page's sections, Taha's
 * email, his profiles and his live projects; anything else (say, a link the AI made up) stays text.
 * His email and WhatsApp number become links even when a reply writes them out as plain text.
 */
export function RichText({ text, onJump }: { text: string; onJump: (id: string) => void }) {
  const clean = text
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*[-*]\s+/gm, "• ")
    .replace(phones, (number) => number.replaceAll(" ", noBreakSpace));
  const parts: ReactNode[] = [];
  let last = 0;
  let key = 0;

  for (const match of clean.matchAll(pattern)) {
    const [whole, label, href, bold, bare, email, phone] = match;
    if (match.index > last) parts.push(clean.slice(last, match.index));
    last = match.index + whole.length;

    if (bold) {
      parts.push(
        <strong key={key++} className="font-semibold">
          {bold}
        </strong>,
      );
      continue;
    }
    const content = label ?? bare ?? email ?? phone;
    const target = email || phone ? own(email, phone) : check(href ?? bare);
    if (!target) {
      parts.push(content);
    } else if (target.kind === "section") {
      parts.push(
        <a
          key={key++}
          href={`#${target.id}`}
          className={linkClass}
          onClick={(event) => {
            event.preventDefault();
            onJump(target.id);
          }}
        >
          {content}
        </a>,
      );
    } else {
      const external = target.kind === "page";
      parts.push(
        <a
          key={key++}
          href={external ? target.href : `mailto:${profile.email}`}
          className={linkClass}
          {...(external && { target: "_blank", rel: "noopener noreferrer" })}
        >
          {content}
        </a>,
      );
    }
  }
  parts.push(clean.slice(last));
  return <>{parts}</>;
}
