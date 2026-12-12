import { answers, unknownReply } from "@/content/yusi-answers";

export const isArabic = (text: string) => /\p{Script=Arabic}/u.test(text);

/** Lowercase, without Arabic diacritics or tatweel (ـ), with the common letter variants unified. */
function normalize(text: string) {
  return text
    .toLowerCase()
    .replace(/\p{Mn}|ـ/gu, "")
    .replace(/[إأآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[‘’]/g, "'")
    .replace(/[^\p{L}\p{N}.+#'\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const escape = (word: string) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** YuSi's best pre-written answer to a question, in its language, or null when none fits. */
export function matchAnswer(question: string): string | null {
  const ar = isArabic(question);
  const text = normalize(question);

  let best: { score: number; reply: string } | null = null;
  for (const answer of answers) {
    let hits = 0;
    for (const word of answer.keywords.en) {
      if (new RegExp(`(^|[^\\p{L}])${escape(normalize(word))}($|[^\\p{L}])`, "u").test(text)) hits += 1;
    }
    for (const word of answer.keywords.ar) {
      if (text.includes(normalize(word))) hits += 1;
    }
    const score = hits * (answer.weight ?? 1);
    if (score > 0 && (!best || score > best.score)) best = { score, reply: ar ? answer.reply.ar : answer.reply.en };
  }
  return best?.reply ?? null;
}

/** YuSi's answer to a typed question when the AI can't answer. */
export function guidedReply(question: string): string {
  return matchAnswer(question) ?? (isArabic(question) ? unknownReply.ar : unknownReply.en);
}

/** The answer behind a quick-question chip. */
export function answerById(id: string) {
  return answers.find((answer) => answer.id === id)?.reply.en ?? unknownReply.en;
}
