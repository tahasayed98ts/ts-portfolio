import { projectsSection } from "@/content/site";
import { yusiLinkTips, yusiSections, yusiTips, type Tip } from "@/content/yusi";

/** A tip ready to show: where the visitor is, what they point at, and a question for the chat. */
export type ResolvedTip = Tip & { key: string; where: string; ask?: string };

const sectionSelector = "main > section[id], footer, header";

/** The section an element is in, keyed as in `yusiSections`. */
export function sectionOf(element: Element) {
  const section = element.closest(sectionSelector);
  if (!section) return null;
  const id = section.id || section.tagName.toLowerCase();
  const info = yusiSections[id];
  return info ? { id, ...info } : null;
}

export function sectionTip(id: string): ResolvedTip | null {
  const info = yusiSections[id];
  if (!info) return null;
  return {
    key: `section:${id}`,
    where: info.label,
    label: info.label,
    tip: info.tip,
    ask: `What’s in the ${info.label} section?`,
  };
}

/** What YuSi says about the element under the pointer, or null to fall back to its section. */
export function elementTip(target: Element): ResolvedTip | null {
  const section = sectionOf(target);
  if (!section) return null;

  const marked = target.closest<HTMLElement>("[data-yusi]");
  const control = target.closest<HTMLElement>("a[href], button, [role=tab], [role=tabpanel]");
  // The innermost wins: a link inside a marked card describes itself.
  const useControl = control && (!marked || marked.contains(control));

  let found: (Tip & { key: string }) | null = null;
  if (useControl) {
    found = controlTip(control, section.id);
  } else if (marked) {
    const key = marked.dataset.yusi!;
    const tip = yusiTips[key];
    if (tip) found = { key, ...tip };
  }
  if (!found) return null;
  return { ...found, key: `${section.id}:${found.key}`, where: section.label, ask: `Tell me about ${found.label}.` };
}

function controlTip(control: HTMLElement, sectionId: string): (Tip & { key: string }) | null {
  const role = control.getAttribute("role");
  if (role === "tab") {
    // The tab's first line reads "Atlas · Fintech dashboard"; its first text node is the name.
    const name = control.querySelector("span")?.firstChild?.textContent?.trim();
    return { key: `tab:${name}`, label: name || yusiLinkTips.tab.label, tip: yusiLinkTips.tab.tip };
  }
  if (role === "tabpanel") return { key: "panel", ...yusiLinkTips.panel };
  if (!(control instanceof HTMLAnchorElement)) return null;

  const href = control.getAttribute("href") ?? "";
  const text = (control.getAttribute("aria-label") ?? control.textContent ?? "").replace(/\s+/g, " ").trim();
  const link = (key: keyof typeof yusiLinkTips) => ({ key, ...yusiLinkTips[key] });

  if (href === "#top") return link("top");
  if (href === "#overview") return link("scroll");
  if (href === "#projects") return sectionId === "top" ? link("shippedFor") : link("projects");
  if (href === "#stack") return link("stack");
  if (href === "#work") return { key: `work:${text}`, label: text || yusiLinkTips.work.label, tip: yusiLinkTips.work.tip };
  if (href === "#contact") {
    if (/^available/i.test(text)) return link("available");
    if (sectionId === "projects") return { key: "invite", ...yusiTips.invite };
    return { key: `contact:${text}`, label: text || yusiLinkTips.contact.label, tip: yusiLinkTips.contact.tip };
  }
  if (href === "#") return /r[ée]sum[ée]/i.test(text) ? link("resume") : null;
  if (href.startsWith("mailto:")) return link("email");

  const project = projectsSection.projects.find((p) => p.href === href);
  if (project) return { key: `project:${project.name}`, ...yusiTips[`project:${project.name}`] };
  if (href.startsWith("https://wa.me/")) return link("whatsapp");
  if (/linkedin\.com/.test(href)) return link("linkedin");
  if (/github\.com/.test(href)) return link("github");
  if (/^https?:\/\//.test(href)) {
    const host = new URL(href).hostname.replace(/^www\./, "");
    return { key: `link:${host}`, label: host, tip: `Opens ${host} in a new tab.` };
  }
  if (href.startsWith("#")) {
    const target = yusiSections[href.slice(1)];
    if (target) return { key: `jump:${href}`, label: target.label, tip: `Jumps to ${target.label}.` };
  }
  return null;
}
