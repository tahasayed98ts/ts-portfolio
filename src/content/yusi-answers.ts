/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  YUSI'S PRE-WRITTEN ANSWERS. The chat's quick questions always use them, and
 *  typed questions do whenever the AI can't answer (no key, rate limit, or a
 *  visitor in the EU, UK or Switzerland). Each has English and Arabic; he
 *  replies in Arabic when the visitor writes in Arabic. Links use [text](url).
 * ─────────────────────────────────────────────────────────────────────────────
 */
import { contact, hero, profile, projectsSection, stackSection } from "@/content/site";

export type Answer = {
  id: string;
  /** Words or phrases that pick this answer, in lowercase. */
  keywords: { en: string[]; ar: string[] };
  /** Matches count this many times (project names beat general questions). */
  weight?: number;
  reply: { en: string; ar: string };
};

const wa = contact.whatsapp.href;
const mail = `mailto:${profile.email}`;
/** Keeps the phone number left-to-right inside Arabic text. The isolate marks are written as code points, so the source has no hidden bidi characters. */
const number = `${String.fromCodePoint(0x2066)}${contact.whatsapp.number}${String.fromCodePoint(0x2069)}`;
const tools = stackSection.tools.map((tool) => tool.name);
const count = projectsSection.projects.length;
const countEn = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][count] ?? String(count);

/** Arabic versions of the project descriptions in site.ts, and extra words that point to each. */
const projectExtras: Record<string, { ar?: string; en: string[]; arWords: string[] }> = {
  Tallah: {
    ar: "موقع وكالة سفر للفنادق والجولات والتأشيرات.",
    en: ["travel", "hotel", "hotels", "tour", "tours", "visa", "visas"],
    arWords: ["طلة", "تله", "سفر", "سياحة", "فنادق", "فندق", "تأشيرات"],
  },
  Qimam: {
    ar: "موقع لشركة تطوير برمجيات.",
    en: ["software company", "software development company"],
    arWords: ["قمم", "شركة برمجيات", "شركة تطوير"],
  },
  Tawaf: {
    ar: "رحلات الحج والعمرة والتأشيرات وفنادق مطلة على الحرم.",
    en: ["hajj", "umrah", "makkah", "mecca", "haram", "pilgrim", "pilgrims"],
    arWords: ["طواف", "حج", "عمرة", "مكة", "الحرم"],
  },
  EngoSoft: {
    ar: "دورات وتدريب للشركات، مبني على Odoo.",
    en: ["odoo", "training", "courses", "course", "engo"],
    arWords: ["انجوسوفت", "إنجوسوفت", "اودو", "أودو", "تدريب", "دورات", "كورسات"],
  },
};

const projectLines = {
  en: projectsSection.projects.map((p) => `• [${p.name}](${p.href}): ${p.description}`).join("\n"),
  ar: projectsSection.projects.map((p) => `• [${p.name}](${p.href}): ${projectExtras[p.name]?.ar ?? p.description}`).join("\n"),
};

export const greeting = `Hi, I’m YuSi! 🌊 Ask me anything about ${profile.name}: his projects, his stack, or how to reach him.`;

/** The quick questions under YuSi's messages. Each answers with the answer of the same id. */
export const chips = [
  { id: "about", label: `What does ${profile.name} build?` },
  { id: "projects", label: "Show me his projects" },
  { id: "stack", label: "What’s his stack?" },
  { id: "hire", label: "How can I hire him?" },
] as const;

export const answers: Answer[] = [
  {
    id: "hello",
    weight: 0.5,
    keywords: {
      en: ["hi", "hello", "hey", "hiya", "yo", "good morning", "good evening", "salam", "marhaba"],
      ar: ["مرحبا", "اهلا", "السلام", "هاي", "هلا", "صباح الخير", "مساء الخير"],
    },
    reply: {
      en: `Hey there! 🌊 I can tell you about ${profile.name}’s projects, his stack, or how to reach him. What would you like to know?`,
      ar: "أهلاً بك! 🌊 يمكنني أن أحدثك عن مشاريع طه، والأدوات التي يستخدمها، أو كيفية التواصل معه. ماذا تود أن تعرف؟",
    },
  },
  {
    id: "about",
    keywords: {
      en: ["build", "builds", "what does he do", "what does taha do", "what he does", "services", "service", "who is", "who's", "about taha", "about him", "developer", "full stack", "fullstack", "specialize", "specialise", "offer", "dashboard", "dashboards", "backend", "backends", "frontend", "web app", "web apps", "background"],
      ar: ["ماذا يعمل", "ماذا يقدم", "من هو", "من طه", "خدمات", "خدماته", "يعمل", "يبني", "مطور", "مبرمج", "تطوير", "لوحة تحكم", "لوحات التحكم", "باك اند", "فرونت"],
    },
    reply: {
      en: `${profile.name} is a full stack developer. He builds fast, accessible web apps, from interfaces and dashboards to the Node.js and Express backends that power them. See his [live projects](#projects).`,
      ar: "طه مطوّر ويب متكامل (Full Stack). يبني تطبيقات ويب سريعة وسهلة الاستخدام، من الواجهات ولوحات التحكم إلى الخوادم المبنية بـ Node.js وExpress. شاهد [مشاريعه المنشورة](#projects).",
    },
  },
  {
    id: "projects",
    keywords: {
      en: ["project", "projects", "work", "portfolio", "sites", "websites", "examples", "clients", "shipped"],
      ar: ["مشاريع", "مشروع", "اعمال", "أعمال", "مواقع", "عملاء", "نماذج"],
    },
    reply: {
      en: `He has shipped ${countEn} live sites for real clients:\n${projectLines.en}\nThey’re all in [Projects](#projects).`,
      ar: `نشر طه ${count} مواقع حقيقية لعملاء فعليين:\n${projectLines.ar}\nتجدها كلها في قسم [المشاريع](#projects).`,
    },
  },
  {
    id: "stack",
    keywords: {
      en: ["stack", "tech", "technology", "technologies", "tools", "skills", "languages", "framework", "frameworks", "react", "next", "nextjs", "next.js", "node", "nodejs", "node.js", "express", "typescript", "javascript", "tailwind", "figma", "framer"],
      ar: ["تقنيات", "تقنية", "ادوات", "أدوات", "مهارات", "لغات", "برمجة", "فريمورك", "رياكت", "نود"],
    },
    reply: {
      en: `He builds with ${tools.join(", ")}, plus Express for backends. They’re on the [Stack](#stack) globe.`,
      ar: `يعمل طه بـ ${tools.join(" و")}، إضافة إلى Express للخوادم. تجدها في قسم [الأدوات](#stack).`,
    },
  },
  {
    id: "hire",
    keywords: {
      en: ["hire", "hiring", "contact", "reach", "email", "mail", "whatsapp", "phone", "call", "talk", "message", "work with", "work together", "collaborate", "get in touch", "number", "linkedin", "connect"],
      ar: ["تواصل", "اتواصل", "توظيف", "اوظف", "أوظف", "واتساب", "واتس", "ايميل", "إيميل", "بريد", "رقم", "هاتف", "تليفون", "اكلم", "اتكلم", "لينكد", "تعاون", "اشتغل"],
    },
    reply: {
      en: `The fastest way is [WhatsApp](${wa}) (${contact.whatsapp.number}). You can also [email him](${mail}) or connect on [LinkedIn](${contact.linkedin.href}). It’s all in [Let’s talk](#contact).`,
      ar: `أسرع طريقة هي [واتساب](${wa}) على الرقم ${number}. ويمكنك أيضاً [مراسلته بالبريد](${mail}) أو التواصل عبر [LinkedIn](${contact.linkedin.href}). كل الطرق في قسم [تواصل](#contact).`,
    },
  },
  {
    id: "available",
    keywords: {
      en: ["available", "availability", "freelance", "freelancer", "full-time", "full time", "part-time", "part time", "remote", "job", "open to", "opportunity", "opportunities"],
      ar: ["متاح", "متفرغ", "فريلانس", "عمل حر", "دوام", "عن بعد", "وظيفة", "فرصة"],
    },
    reply: {
      en: `The site says he’s ${hero.badge.label.toLowerCase()}. For details like freelance or full-time and timelines, ask him on [WhatsApp](${wa}).`,
      ar: `حسب الموقع، طه متاح لمشاريع جديدة. لتفاصيل مثل العمل الحر أو الدوام الكامل والمواعيد، اسأله على [واتساب](${wa}).`,
    },
  },
  {
    id: "price",
    keywords: {
      en: ["price", "pricing", "cost", "costs", "rate", "rates", "budget", "quote", "charge", "how much", "fee", "fees", "salary"],
      ar: ["سعر", "اسعار", "أسعار", "تكلفة", "التكلفة", "ميزانية", "كم يكلف", "بكم", "عرض سعر", "راتب"],
    },
    reply: {
      en: `Pricing depends on the project. Tell ${profile.name} what you have in mind on [WhatsApp](${wa}) and he’ll get back to you with a quote.`,
      ar: `التكلفة تعتمد على المشروع. أخبر طه بفكرتك على [واتساب](${wa}) وسيرد عليك بعرض سعر.`,
    },
  },
  {
    id: "resume",
    weight: 2,
    keywords: {
      en: ["resume", "résumé", "cv", "curriculum"],
      ar: ["سيرة", "السيرة الذاتية", "سي في"],
    },
    reply: {
      en: `His résumé isn’t online yet. Ask him for it on [WhatsApp](${wa}) or by [email](${mail}).`,
      ar: `السيرة الذاتية غير منشورة بعد. اطلبها منه عبر [واتساب](${wa}) أو [البريد](${mail}).`,
    },
  },
  ...projectsSection.projects.map(
    (p): Answer => ({
      id: `project:${p.name}`,
      weight: 3,
      keywords: {
        en: [p.name.toLowerCase(), ...(projectExtras[p.name]?.en ?? [])],
        ar: projectExtras[p.name]?.arWords ?? [],
      },
      reply: {
        en: `[${p.name}](${p.href}): ${p.description} It’s live, so take a look!`,
        ar: `[${p.name}](${p.href}): ${projectExtras[p.name]?.ar ?? p.description} الموقع منشور، ألقِ نظرة!`,
      },
    }),
  ),
  {
    id: "yusi",
    weight: 2,
    keywords: {
      en: ["who are you", "what are you", "yusi", "your name", "bot", "robot", "ai", "assistant", "aquaman", "are you real"],
      ar: ["من انت", "مين انت", "اسمك", "يوسي", "روبوت", "بوت", "ذكاء"],
    },
    reply: {
      en: `I’m YuSi, ${profile.name}’s little sea-hero sidekick! I explain the page as you explore and answer questions about ${profile.name}.`,
      ar: "أنا يوسي، رفيق طه البحري الصغير! أشرح لك أجزاء الموقع وأجيب عن أسئلتك حول طه.",
    },
  },
  {
    id: "site",
    weight: 2,
    keywords: {
      en: ["this site", "this website", "built with", "made with", "how was", "animation", "animations", "webgl", "bubbles", "creature", "globe"],
      ar: ["هذا الموقع", "الموقع ده", "مبني", "مصنوع", "الانيميشن", "الأنيميشن", "الحركة"],
    },
    reply: {
      en: "This site is built with Next.js, React, TypeScript and Tailwind CSS, with WebGL for the bubbles, the glass creature and the globe.",
      ar: "هذا الموقع مبني بـ Next.js وReact وTypeScript وTailwind CSS، مع WebGL للفقاعات والمخلوق الزجاجي والكرة الأرضية.",
    },
  },
  {
    id: "location",
    keywords: {
      en: ["where", "based", "location", "country", "city", "live", "lives"],
      ar: ["اين", "أين", "فين", "مقيم", "يعيش", "بلد", "مدينة", "دولة"],
    },
    reply: {
      en: `His location isn’t listed on the site. Ask him on [WhatsApp](${wa})!`,
      ar: `مكان إقامته غير مذكور في الموقع. اسأله على [واتساب](${wa})!`,
    },
  },
  {
    id: "thanks",
    keywords: {
      en: ["thanks", "thank you", "thx", "cheers", "appreciate", "great", "awesome", "cool"],
      ar: ["شكرا", "شكراً", "تسلم", "ممتاز", "رائع", "جميل"],
    },
    reply: {
      en: "Anytime! 🌊 Anything else I can help with?",
      ar: "على الرحب والسعة! 🌊 هل هناك شيء آخر أساعدك فيه؟",
    },
  },
];

export const unknownReply = {
  en: `I’m not sure about that one. ${profile.name} can answer you directly on [WhatsApp](${wa}) or by [email](${mail}).`,
  ar: `لست متأكداً من ذلك. يمكن لطه أن يجيبك مباشرة على [واتساب](${wa}) أو عبر [البريد](${mail}).`,
};
