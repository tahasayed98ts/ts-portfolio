/**
 * Google's terms only allow the paid Gemini API for apps offered to people in the European Economic
 * Area, Switzerland and the UK, so on the free tier YuSi answers those visitors from his pre-written
 * replies instead. The country comes from the host's geo header when there is one (Vercel,
 * Cloudflare); otherwise the browser's time zone stands in for it.
 */

/** EU and EEA members (with the EU's outermost regions and Åland), Switzerland, the UK and the
 *  British Crown dependencies and Gibraltar, erring on the side of caution. */
const restrictedCountries = new Set([
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV",
  "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE",
  "IS", "LI", "NO",
  "CH", "GB", "UK",
  "AX", "GF", "GP", "MQ", "RE", "YT", "MF",
  "GG", "JE", "IM", "GI",
]);

/** Time zones used in those places that don't start with "Europe/". */
const restrictedZones = new Set([
  "Atlantic/Canary", "Atlantic/Madeira", "Atlantic/Azores", "Atlantic/Reykjavik", "Atlantic/Faroe",
  "Africa/Ceuta", "Arctic/Longyearbyen", "Asia/Nicosia", "Asia/Famagusta",
  "America/Cayenne", "America/Guadeloupe", "America/Martinique", "America/Marigot",
  "Indian/Reunion", "Indian/Mayotte", "GB", "GB-Eire", "Eire", "Iceland",
]);

export function isRestrictedRegion(country: string | null | undefined, timeZone: string | null | undefined) {
  if (country) return restrictedCountries.has(country.toUpperCase());
  if (!timeZone) return false;
  // Every Europe/* zone, including non-EEA ones such as Europe/Istanbul: better too careful than not.
  return timeZone.startsWith("Europe/") || restrictedZones.has(timeZone);
}
