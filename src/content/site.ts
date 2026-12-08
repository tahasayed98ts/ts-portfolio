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
  role: "Frontend Developer",
  summary:
    "Frontend developer crafting fast, accessible and beautifully detailed web experiences.",
  email: "hello@example.com", // TODO: your contact email
  resumeUrl: "#", // TODO: link to your CV (e.g. /resume.pdf in /public)
  location: "Your city",
};

export const navLinks: Link[] = [
  { label: "Work", href: "#work" },
  { label: "Stack", href: "#stack" },
  { label: "Contact", href: "#contact" },
];

export const socials = [
  { label: "GitHub", href: "https://github.com/", icon: "github" },
  { label: "LinkedIn", href: "https://www.linkedin.com/", icon: "linkedin" },
  { label: "X", href: "https://x.com/", icon: "x" },
] as const;

/* ── Hero ─────────────────────────────────────────────────────────────────── */

export const hero = {
  badge: { label: "Available for new projects", href: "#contact" },
  title: "Building Beautiful Web Experiences",
  intro:
    "I'm Taha, a frontend developer who designs and builds fast, accessible interfaces for the web — from the first sketch to the final pixel in production.",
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
    tag: "Frontend & UI",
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
    role: "Frontend developer",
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
      links: projects.map((project) => ({ label: project.name, href: "#work" })),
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
  note: "Built with Next.js & Tailwind CSS",
};
