/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  YUSI'S LINES: what the site guide says as visitors move around the page.
 *  Facts come from site.ts, so they stay in sync when the site copy changes.
 *  His chat answers (used when the AI is unavailable) are in yusi-answers.ts.
 * ─────────────────────────────────────────────────────────────────────────────
 */
import { profile, projectsSection, stackSection } from "@/content/site";

export type Side = "left" | "right";

/** What YuSi says about a part of the page. `label` names it in his "you are here" line. */
export type Tip = { label: string; tip: string };

const count = projectsSection.projects.length;
const countWord = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"][count] ?? String(count);
const tools = stackSection.tools.map((tool) => tool.name);
const toolList = `${tools.slice(0, -1).join(", ")} and ${tools[tools.length - 1]}`;

export const yusiCopy = {
  name: "YuSi",
  role: `${profile.name}’s site guide`,
  /** Accessible name of the button that opens the chat. */
  button: `Chat with YuSi, ${profile.name}’s site guide`,
  /** First words, once per visit. */
  hello: "Hi, I’m YuSi! Point at anything and I’ll tell you what it is. Click me to chat.",
  /** The same on touch screens, where he explains each section as you scroll. */
  helloTouch: "Hi, I’m YuSi! I’ll tell you about each part of the page as you scroll. Tap me to chat.",
  /** After the visitor closes a few tips in a row. */
  muted: "Got it, I’ll keep quiet. You can turn my tips back on in the chat.",
};

/**
 * One entry per section, keyed by its id (the header and footer by tag name). `side` is where YuSi
 * prefers to float while it's on screen; he still moves to whichever side covers less text.
 */
export const yusiSections: Record<string, Tip & { side: Side }> = {
  header: {
    label: "Top bar",
    side: "right",
    tip: `The menu. Jump to Projects, Stack or Contact, or tap Let’s talk to reach ${profile.name}.`,
  },
  top: {
    label: "Intro",
    side: "right",
    tip: "Welcome aboard! These glass bubbles are lit by a lamp that follows your pointer. Scroll down and I’ll swim along.",
  },
  overview: {
    label: "Overview",
    side: "left",
    tip: `Meet ${profile.name}: a full stack developer building fast, accessible web apps, from interfaces and dashboards to Node.js backends.`,
  },
  craft: {
    label: "Motion & interaction",
    side: "right",
    tip: "A glass creature swims here while the lamp follows your pointer: a showcase of smooth, purposeful motion.",
  },
  stack: {
    label: "Stack",
    side: "left",
    tip: `The tools ${profile.name} builds with: ${toolList}.`,
  },
  projects: {
    label: "Projects",
    side: "right",
    tip: `${countWord} live sites ${profile.name} shipped for real clients. Each card opens the real site in a new tab.`,
  },
  work: {
    label: "Selected work",
    side: "left",
    tip: "Case studies. Pick one on the left to see its brief, stack and timeline.",
  },
  contact: {
    label: "Let’s talk",
    side: "right",
    tip: `Tap a notification on the phone to message ${profile.name} on WhatsApp, connect on LinkedIn or browse his GitHub.`,
  },
  footer: {
    label: "Footer",
    side: "left",
    tip: "Quick links, the live projects, email and socials. The arrow takes you back to the top.",
  },
};

/** Parts of the page marked with `data-yusi="key"`. Project cards use `project:<name>`. */
export const yusiTips: Record<string, Tip> = {
  workspace: {
    label: "Workspace mockup",
    tip: `A glass workspace mockup: a taste of the dashboard interfaces ${profile.name} designs and builds.`,
  },
  "case-study": {
    label: "Case study",
    tip: "A case study teaser. Read case study jumps down to Selected work.",
  },
  invite: {
    label: "Next up: yours",
    tip: "Your project could be the next card here! This jumps to the contact section.",
  },
  "live-count": {
    label: "Live websites",
    tip: `${countWord} sites ${profile.name} built are live right now.`,
  },
  ...Object.fromEntries(
    projectsSection.projects.map((project) => [
      `project:${project.name}`,
      { label: project.name, tip: `${project.description} Opens the live site in a new tab.` },
    ]),
  ),
};

/** Links, matched by where they go. */
export const yusiLinkTips = {
  top: { label: "Back to top", tip: "Takes you back to the top of the page." },
  scroll: { label: "Scroll", tip: "Scroll down to start the tour." },
  shippedFor: { label: "Live projects", tip: `The live sites ${profile.name} built. Click to see them.` },
  projects: { label: "Projects", tip: "Jumps to the live projects." },
  stack: { label: "Stack", tip: `Jumps to the tools ${profile.name} builds with.` },
  work: { label: "Selected work", tip: "Jumps to the case studies in Selected work." },
  available: {
    label: "Available for new projects",
    tip: `${profile.name} is open to new projects. This jumps to the contact section.`,
  },
  contact: { label: "Contact", tip: "Jumps to the contact section: WhatsApp, LinkedIn and GitHub." },
  resume: { label: "Résumé", tip: `${profile.name}’s résumé is coming soon. Want it now? Ask him on WhatsApp.` },
  whatsapp: { label: "WhatsApp", tip: `Message ${profile.name} on WhatsApp, the fastest way to reach him.` },
  linkedin: { label: "LinkedIn", tip: `${profile.name}’s LinkedIn profile. Opens in a new tab.` },
  github: { label: "GitHub", tip: `${profile.name}’s GitHub, with his code and repositories. Opens in a new tab.` },
  email: { label: "Email", tip: `Opens your email app to write to ${profile.name}.` },
  tab: { label: "Case study", tip: "Shows this case study’s details on the right." },
  panel: { label: "Case study details", tip: "The selected case study: its brief, stack and timeline." },
} satisfies Record<string, Tip>;
