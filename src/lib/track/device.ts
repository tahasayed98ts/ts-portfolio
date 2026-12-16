/**
 * Reads the device, operating system and browser from a user agent, plus the source of a visit.
 * Covers the browsers people actually use; anything else is reported as "Other".
 */

export type Device = {
  type: "phone" | "tablet" | "computer";
  model?: string;
  os: string;
  osVersion?: string;
  browser: string;
  browserVersion?: string;
};

const bots =
  /bot\b|bot\/|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|embedly|quora link|whatsapp\/|telegrambot|discordbot|vercel|uptime|monitor|curl\/|wget|python-requests|python-urllib|axios|node-fetch|go-http|java\/|okhttp|httpclient|scrapy|phantomjs|puppeteer|playwright|selenium|chrome-lighthouse|gtmetrix|semrush|ahrefs|mj12|dotbot|petalbot|bytespider|gptbot|claudebot|perplexity|ccbot|amazonbot|applebot/i;

export const isBot = (ua: string) => !ua || ua.length < 20 || bots.test(ua);

const version = (value: string | undefined) => value?.replaceAll("_", ".").replace(/(\.0)+$/, "") || undefined;

export function parseUserAgent(ua: string, hints: { model?: string; platformVersion?: string } = {}): Device {
  let os = "Other";
  let osVersion: string | undefined;
  let m: RegExpMatchArray | null;

  if ((m = ua.match(/iPhone OS ([\d_]+)/)) || /iPhone/.test(ua)) {
    os = "iOS";
    osVersion = version(m?.[1]);
  } else if ((m = ua.match(/iPad.*?OS ([\d_]+)/)) || /iPad/.test(ua)) {
    os = "iPadOS";
    osVersion = version(m?.[1]);
  } else if ((m = ua.match(/Android ([\d.]+)/)) || /Android/.test(ua)) {
    os = "Android";
    osVersion = m?.[1];
  } else if ((m = ua.match(/Windows NT ([\d.]+)/))) {
    os = "Windows";
    const nt = m[1];
    // Windows 11 still says "NT 10.0"; client hints tell them apart (platformVersion 13+ is 11).
    const major = Number(hints.platformVersion?.split(".")[0]);
    osVersion =
      nt === "10.0" ? (major >= 13 ? "11" : major > 0 ? "10" : "10 or 11") : ({ "6.3": "8.1", "6.2": "8", "6.1": "7" }[nt] ?? nt);
  } else if (/CrOS/.test(ua)) {
    os = "ChromeOS";
  } else if ((m = ua.match(/Mac OS X ([\d_.]+)/))) {
    os = "macOS";
    // Safari freezes this at 10.15.7, so it's only shown when the browser says something newer.
    const v = version(m[1]);
    osVersion = v && v !== "10.15.7" ? v : hints.platformVersion ? version(hints.platformVersion) : undefined;
  } else if (/Linux/.test(ua)) {
    os = "Linux";
  }

  let browser = "Other";
  let browserVersion: string | undefined;
  const pick = (name: string, pattern: RegExp) => {
    const found = ua.match(pattern);
    if (!found) return false;
    browser = name;
    browserVersion = found[1]?.split(".").slice(0, 2).join(".");
    return true;
  };
  // Order matters: most browsers also claim to be Chrome and Safari.
  void (
    pick("Instagram", /Instagram ([\d.]+)/) ||
    pick("Facebook", /FBAV\/([\d.]+)/) ||
    pick("LinkedIn", /LinkedInApp(?:\/([\d.]+))?/) ||
    pick("Edge", /Edg(?:e|A|iOS)?\/([\d.]+)/) ||
    pick("Opera", /(?:OPR|OPiOS)\/([\d.]+)/) ||
    pick("Samsung Internet", /SamsungBrowser\/([\d.]+)/) ||
    pick("Yandex", /YaBrowser\/([\d.]+)/) ||
    pick("Firefox", /(?:Firefox|FxiOS)\/([\d.]+)/) ||
    pick("Chrome", /(?:Chrome|CriOS)\/([\d.]+)/) ||
    pick("Safari", /Version\/([\d.]+).*Safari/)
  );

  const tablet = os === "iPadOS" || /Tablet|SM-T\d|Tab\b/.test(ua) || (os === "Android" && !/Mobile/.test(ua));
  const phone = !tablet && (os === "iOS" || /Mobi|Android/.test(ua));
  const type = tablet ? "tablet" : phone ? "phone" : "computer";

  let model = hints.model?.trim() || undefined;
  if (!model && os === "Android") {
    // Older Android browsers still name the model: "Android 13; SM-S911B Build/…". "K" is a placeholder.
    const named = ua.match(/Android [\d.]+; (?:[a-z]{2}-[a-z]{2}; )?([^;)]+?)(?: Build\/[^;)]*)?\)/i)?.[1]?.trim();
    if (named && named !== "K" && !/^wv$/i.test(named)) model = named;
  }
  if (!model && os === "iOS") model = "iPhone";
  if (!model && os === "iPadOS") model = "iPad";
  if (!model && os === "macOS") model = "Mac";

  return { type, model, os, osVersion, browser, browserVersion };
}

const sources: [RegExp, string][] = [
  [/(^|\.)google\./, "Google"],
  [/(^|\.)bing\.com$/, "Bing"],
  [/(^|\.)duckduckgo\.com$/, "DuckDuckGo"],
  [/(^|\.)yahoo\./, "Yahoo"],
  [/(^|\.)yandex\./, "Yandex"],
  [/(^|\.)(chatgpt\.com|openai\.com)$/, "ChatGPT"],
  [/(^|\.)(perplexity\.ai)$/, "Perplexity"],
  [/(^|\.)(claude\.ai)$/, "Claude"],
  [/(^|\.)(linkedin\.com|lnkd\.in)$/, "LinkedIn"],
  [/(^|\.)(whatsapp\.com|wa\.me)$/, "WhatsApp"],
  [/(^|\.)(facebook\.com|fb\.com|fb\.me|messenger\.com)$/, "Facebook"],
  [/(^|\.)instagram\.com$/, "Instagram"],
  [/(^|\.)(t\.co|twitter\.com|x\.com)$/, "X"],
  [/(^|\.)(t\.me|telegram\.org)$/, "Telegram"],
  [/(^|\.)github\.(com|io)$/, "GitHub"],
  [/(^|\.)reddit\.com$/, "Reddit"],
  [/(^|\.)(youtube\.com|youtu\.be)$/, "YouTube"],
  [/(^|\.)(mail\.google\.com|outlook\.(live|office)\.com)$/, "Email"],
];

/** Where a visit came from: a utm_source/ref on the landing address, the referrer, or the in-app browser. */
export function visitSource(landing: string, referrer: string, ua: string, ownHost?: string): string {
  try {
    const params = new URL(landing, "https://x").searchParams;
    const tagged = params.get("utm_source") || params.get("ref") || params.get("source");
    if (tagged) return named(tagged.trim().slice(0, 40));
  } catch {
    // Not a URL: ignore the tag.
  }
  if (/Instagram/.test(ua)) return "Instagram";
  if (/FBAN|FBAV/.test(ua)) return "Facebook";
  if (/LinkedInApp/.test(ua)) return "LinkedIn";
  if (/WhatsApp/i.test(ua)) return "WhatsApp";

  if (!referrer) return "Direct";
  let host: string;
  try {
    host = new URL(referrer).hostname.toLowerCase();
  } catch {
    return "Direct";
  }
  if (ownHost && host === ownHost.toLowerCase()) return "Direct";
  if (host.endsWith("vercel.app") || host === "tahasayed.dev" || host.endsWith(".tahasayed.dev")) return "Direct";
  for (const [pattern, name] of sources) if (pattern.test(host)) return name;
  return host.replace(/^www\./, "");
}

/** "linkedin" → "LinkedIn", so tagged and untagged visits group together. */
function named(tag: string) {
  const lower = tag.toLowerCase();
  for (const [, name] of sources) if (name.toLowerCase() === lower) return name;
  return tag;
}
