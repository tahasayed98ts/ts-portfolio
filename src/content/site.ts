/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  ALL SITE COPY LIVES IN THIS FILE.
 *
 *  Everything below is PLACEHOLDER text that shows the layout. Replace it with
 *  your real story, projects, numbers and links before publishing — the
 *  projects, metrics and feedback are examples, not real work.
 * ─────────────────────────────────────────────────────────────────────────────
 */
import {
  siFigma,
  siFramer,
  siNextdotjs,
  siNodedotjs,
  siReact,
  siTailwindcss,
  siTypescript,
  type SimpleIcon,
} from "simple-icons";

export type Link = { label: string; href: string };

export const profile = {
  name: "Taha",
  /** As on LinkedIn; used where a full name reads more naturally (notifications, structured data). */
  fullName: "Taha Sayed",
  role: "Full Stack Developer",
  summary:
    "Full stack developer building fast, accessible web apps, from interfaces and dashboards to the Node.js and Express backends that power them.",
  email: "tahasayed11998ts@icloud.com",
  resumeUrl: "#", // TODO: link to your CV (e.g. /resume.pdf in /public)
  location: "Your city",
};

export const navLinks: Link[] = [
  { label: "Projects", href: "#projects" },
  { label: "Stack", href: "#stack" },
  { label: "Contact", href: "#contact" },
];

/** Real contact channels (used by "Let's talk" and the footer). */
export const contact = {
  whatsapp: {
    /** As shown on the page. */
    number: "+20 10 4380 2036",
    /** wa.me wants the international number as digits only; `text` pre-fills the first message. */
    href: `https://wa.me/201043802036?text=${encodeURIComponent("Hi Taha, I found your portfolio and would like to talk.")}`,
  },
  linkedin: { href: "https://www.linkedin.com/in/taha-sayed-3852281bb/" },
  github: { username: "tahasayed98ts", href: "https://github.com/tahasayed98ts" },
};

export const socials = [
  { label: "GitHub", href: contact.github.href, icon: "github" },
  { label: "LinkedIn", href: contact.linkedin.href, icon: "linkedin" },
  { label: "WhatsApp", href: contact.whatsapp.href, icon: "whatsapp" },
] as const;

/* ── Intro (the opening screen) ───────────────────────────────────────────── */

export const intro = {
  eyebrow: `${profile.fullName} — ${profile.role}`,
  /** One line each; the lamp in the scene lights them. */
  title: ["Bringing ideas", "to light"],
  lead: "I turn rough ideas into fast, accessible interfaces that people enjoy using.",
  /** Followed by the names of the live projects (projectsSection). */
  work: { label: "Shipped for", href: "#projects" },
  scroll: { label: "Scroll", href: "#overview" },
};

/* ── Hero ─────────────────────────────────────────────────────────────────── */

export const hero = {
  badge: { label: "Available for new projects", href: "#contact" },
  title: "Building Beautiful Web Experiences",
  intro:
    "I'm Taha, a full stack developer who builds fast, accessible web apps, from interfaces and dashboards to the Node.js and Express backends that power them.",
  cta: { label: "View my work", href: "#work" },
};

/** Content of the glass "workspace" mockup under the hero headline. */
export const workspace = {
  menu: ["Overview", "Projects", "Experience", "Stack", "Writing", "Gallery"],
  menuFooter: ["Shortcuts", "Settings", "Contact"],
  search: "Search projects",
  filters: ["All", "Web", "Mobile"],
  controls: ["Year: 2026", "Sort by"],
  intro: {
    title: "5+ years",
    subtitle: "Building for the web",
    tag: "Full stack",
    side: ["Based in", "Your city", "Open to remote"],
  },
  focus: {
    title: "Focus",
    note: "This month: polishing my design system",
    items: ["Design systems", "Performance", "Accessibility", "Motion design", "Testing"],
  },
  question: {
    votes: 24,
    title: "Do you take freelance work?",
    body: "Yes — I'm open to freelance and full-time roles. Tell me about your project and timeline.",
  },
  featured: {
    tag: "Web app",
    progress: 0.55,
  },
  chart: {
    title: "Shipped per month",
    bars: [
      { label: "Jul", value: 0.92, fill: 0.15, color: "violet" },
      { label: "Aug", value: 0.65, fill: 0 },
      { label: "Sep", value: 1, fill: 0.12, color: "teal" },
      { label: "Oct", value: 0.67, fill: 0 },
      { label: "Nov", value: 0.86, fill: 0 },
    ],
  },
  feedback: {
    title: "Recent feedback",
    subtitle: "From a client project",
    quote:
      "A placeholder quote from someone you've worked with. Swap in a real testimonial about your craft, communication and results.",
    author: "Client name, Company",
  },
  activity: {
    title: "Activity",
    items: [
      { title: "Shipped Atlas v2", text: "Released to production", time: "2d ago" },
      { title: "New article", text: "Designing with glass", time: "5d ago" },
      { title: "Open source", text: "Merged a pull request", time: "1w ago" },
      { title: "Talk", text: "Spoke at a local meetup", time: "2w ago" },
    ],
    footer: "4 updates",
    action: "See all",
  },
  score: { value: 98, label: "Average Lighthouse performance score" },
  ring: { value: "5+", label: "Years of experience" },
  caseStudy: {
    title: "Case study: Atlas",
    body: "How I rebuilt a fintech dashboard into a fast, accessible product the whole team loves to use.",
    cta: { label: "Read case study", href: "#work" },
  },
};

/* ── Craft (the glass creature under the hero) ────────────────────────────── */

export const craft = {
  eyebrow: "Motion & interaction",
  /** One line each; the lamp in the scene lights them. */
  title: ["Interfaces", "with a pulse"],
  lead: "Motion with a purpose, interactions that answer back, and frames that never drop.",
};

/* ── Stack (globe section) ────────────────────────────────────────────────── */

export type Tool = { name: string; icon: SimpleIcon };

export const stackSection = {
  titleTop: "Tools I use to build",
  titleLeft: "across",
  titleRight: "the stack",
  /** Seven tools; the first one sits on the highlighted tile. */
  tools: [
    { name: "TypeScript", icon: siTypescript },
    { name: "Figma", icon: siFigma },
    { name: "React", icon: siReact },
    { name: "Framer", icon: siFramer },
    { name: "Tailwind", icon: siTailwindcss },
    { name: "Node.js", icon: siNodedotjs },
    { name: "Next.js", icon: siNextdotjs },
  ] satisfies Tool[],
};

/* ── Projects (bento) ─────────────────────────────────────────────────────── */

/** A live client site, shown in the Projects bento. */
export type LiveProject = {
  name: string;
  /** One short sentence; two lines on the desktop cards, so keep it under about 50 characters. */
  description: string;
  href: string;
  /** Language of the linked page (hreflang). */
  lang: string;
  /** In /public/projects. */
  image: { src: string; width: number; height: number; alt: string };
};

export const projectsSection = {
  eyebrow: "Projects",
  title: "Shipped for real clients",
  /** Real, live work. The first, third and fourth go in the outer tall cards (framed screenshots):
   *  top left, bottom right and top right. The second sits under the orb, so it suits a raw
   *  full-width screenshot. */
  projects: [
    {
      name: "Tallah",
      description: "Travel agency site for hotels, tours and visas.",
      href: "https://www.tallah.travel/ar",
      lang: "ar",
      image: {
        src: "/projects/tallah.webp",
        width: 551,
        height: 346,
        alt: "Tallah’s Arabic homepage: an aerial photo of a turquoise bay above a hotel search bar",
      },
    },
    {
      name: "Qimam",
      description: "Website for a software development company.",
      href: "https://qimam-sigma.vercel.app/en/projects",
      lang: "en",
      image: {
        src: "/projects/qimam.png",
        width: 1917,
        height: 956,
        alt: "Qimam’s homepage: “Software Development Solutions” beside a glowing violet light beam",
      },
    },
    {
      name: "Tawaf",
      description: "Hajj and Umrah trips, visas and Haram-view hotels.",
      href: "https://tawafgroups.com/ar",
      lang: "ar",
      image: {
        src: "/projects/tawaf.webp",
        width: 551,
        height: 346,
        alt: "Tawaf’s Arabic homepage: pilgrims around the Kaaba in Makkah below the site’s menu",
      },
    },
    {
      name: "EngoSoft",
      description: "Courses and corporate training, built with Odoo.",
      href: "https://engosoft.com/",
      lang: "ar",
      image: {
        src: "/projects/engosoft.webp",
        width: 1102,
        height: 692,
        alt: "EngoSoft’s Arabic homepage: a learner with a laptop on a blue beanbag beside the site’s headline",
      },
    },
  ] satisfies LiveProject[],
  /** Placeholder cards until more projects are ready. */
  invite: {
    title: "Next up: yours",
    body: "Have a project in mind? Let’s talk about it.",
    href: "#contact",
  },
  liveLabel: "live websites",
  github: { label: "My GitHub", href: contact.github.href },
};

/* ── Selected work ────────────────────────────────────────────────────────── */

export type Project = {
  name: string;
  category: string;
  /** One or two sentences, shown in the project list. */
  summary: string;
  year: string;
  role: string;
  client: string;
  platform: string;
  team: string;
  duration: string;
  stack: string[];
  /** Tabs shown in the preview window's header. */
  sections: string[];
  responsibilities: string[];
  impact: { label: string; value: string; amount: number };
  milestones: { from: string; to: string; label: string; detail: string; result: string }[];
  chart: { label: string; value: number }[];
  scores: { label: string; value: string }[];
  /** Hue shift (degrees) applied to the shared cover artwork. */
  hue: number;
  href?: string;
};

export const workSection = {
  titleLead: "Selected",
  titleRest: "work, crafted from first sketch to final pixel",
  cta: { label: "Let's work together", href: "#contact" },
};

export const projects: Project[] = [
  {
    name: "Atlas",
    category: "Fintech dashboard",
    summary:
      "A real-time analytics dashboard that helps a finance team spot trends and make decisions in minutes instead of days.",
    year: "2026",
    role: "Lead frontend",
    client: "Fintech startup",
    platform: "Web app",
    team: "4 people",
    duration: "5 months",
    stack: ["Next.js", "TypeScript", "Tailwind", "PostgreSQL"],
    sections: ["Overview", "Insights", "Reports", "Team", "Settings"],
    responsibilities: ["Design system", "Data visualisation", "Performance", "Accessibility"],
    impact: { label: "Faster reporting", value: "3×", amount: 0.72 },
    milestones: [
      { from: "Jan", to: "Feb", label: "Discovery", detail: "6 weeks", result: "Research" },
      { from: "Mar", to: "May", label: "Build", detail: "10 weeks", result: "v1 shipped" },
    ],
    chart: [
      { label: "Perf", value: 0.98 },
      { label: "A11y", value: 0.76 },
      { label: "SEO", value: 0.5 },
      { label: "Best", value: 0.99 },
    ],
    scores: [
      { label: "Performance", value: "98" },
      { label: "Accessibility", value: "100" },
    ],
    hue: 0,
  },
  {
    name: "Driftwood",
    category: "E-commerce storefront",
    summary:
      "A headless storefront with instant search and a checkout that converts — rebuilt from a slow legacy theme.",
    year: "2025",
    role: "Full stack",
    client: "Lifestyle brand",
    platform: "Web store",
    team: "3 people",
    duration: "4 months",
    stack: ["React", "TypeScript", "Node.js", "Stripe"],
    sections: ["Shop", "Collections", "Journal", "About", "Cart"],
    responsibilities: ["Storefront UI", "Checkout flow", "Search", "Analytics"],
    impact: { label: "More conversions", value: "+38%", amount: 0.58 },
    milestones: [
      { from: "Apr", to: "May", label: "Prototype", detail: "4 weeks", result: "Tested" },
      { from: "Jun", to: "Aug", label: "Launch", detail: "9 weeks", result: "Live" },
    ],
    chart: [
      { label: "Perf", value: 0.94 },
      { label: "A11y", value: 0.88 },
      { label: "SEO", value: 0.72 },
      { label: "Best", value: 0.96 },
    ],
    scores: [
      { label: "Performance", value: "94" },
      { label: "Conversion", value: "+38%" },
    ],
    hue: 140,
  },
  {
    name: "Nimbus",
    category: "Design system",
    summary:
      "A themeable component library and documentation site shared by five product teams, with glass, outline and flat styles.",
    year: "2025",
    role: "Design engineer",
    client: "SaaS company",
    platform: "Library + docs",
    team: "5 teams",
    duration: "Ongoing",
    stack: ["React", "Figma", "Storybook", "Tailwind"],
    sections: ["Docs", "Components", "Tokens", "Patterns", "Changelog"],
    responsibilities: ["Tokens", "Components", "Documentation", "Figma kit"],
    impact: { label: "Faster delivery", value: "2×", amount: 0.64 },
    milestones: [
      { from: "Sep", to: "Oct", label: "Foundations", detail: "6 weeks", result: "Tokens" },
      { from: "Nov", to: "Jan", label: "Rollout", detail: "12 weeks", result: "5 teams" },
    ],
    chart: [
      { label: "Perf", value: 0.97 },
      { label: "A11y", value: 1 },
      { label: "SEO", value: 0.62 },
      { label: "Best", value: 0.92 },
    ],
    scores: [
      { label: "Components", value: "60+" },
      { label: "Accessibility", value: "100" },
    ],
    hue: 290,
  },
];

/* ── Let's talk (contact) ─────────────────────────────────────────────────── */

export type PhoneNotification = {
  /** The app it comes from; picks the icon. */
  app: "WhatsApp" | "LinkedIn" | "GitHub";
  /** Sender initials. When set, the icon is a contact photo with the app as a small badge,
   *  the way iOS shows messages. */
  avatar?: string;
  title: string;
  body: string;
  href: string;
};

export const contactSection = {
  titleLead: "Let’s talk.",
  titleRest: "I’m one tap away",
  intro:
    "Have a project, a role or a question? Tap a notification to message me on WhatsApp, connect on LinkedIn or follow my work on GitHub.",
  /** Top to bottom as they end up on the lock screen. They arrive bottom first, so the last
   *  one to land sits on top. */
  notifications: [
    {
      app: "WhatsApp",
      avatar: "TS",
      title: profile.fullName,
      body: `Hi! Got a project in mind? Message me on WhatsApp: ${contact.whatsapp.number.replaceAll(" ", " ")}`,
      href: contact.whatsapp.href,
    },
    {
      app: "LinkedIn",
      title: "New invitation",
      body: `${profile.fullName}, ${profile.role}, wants to connect with you.`,
      href: contact.linkedin.href,
    },
    {
      app: "GitHub",
      title: contact.github.username,
      body: "Browse my repositories and follow along to see what I build next.",
      href: contact.github.href,
    },
  ] satisfies PhoneNotification[],
};

/* ── Footer ───────────────────────────────────────────────────────────────── */

export const footer = {
  columns: [
    {
      title: "Navigate",
      links: [
        { label: "Home", href: "#top" },
        { label: "Work", href: "#work" },
        { label: "Stack", href: "#stack" },
      ],
    },
    {
      title: "Projects",
      /** The live sites from the Projects bento (they open in a new tab). */
      links: projectsSection.projects.map((project) => ({ label: project.name, href: project.href })),
    },
    {
      title: "Contact",
      links: [
        { label: "Email me", href: `mailto:${profile.email}` },
        { label: "Résumé", href: profile.resumeUrl },
      ],
    },
  ] satisfies { title: string; links: Link[] }[],
  socialTitle: "Follow me",
  copyright: `© 2026 ${profile.name}`,
};
