import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

/**
 * The dashboard's sign-in: one password (ADMIN_PASSWORD), and a signed cookie that lasts 7 days.
 * Changing the password signs every browser out.
 */

export const sessionCookie = "ts_admin";
export const sessionDays = 7;

const secret = () => {
  const password = process.env.ADMIN_PASSWORD;
  return password ? createHmac("sha256", "ts-portfolio/admin-session").update(password).digest() : null;
};

const signature = (key: Buffer, expires: number) => createHmac("sha256", key).update(String(expires)).digest("base64url");

export const adminConfigured = () => Boolean(process.env.ADMIN_PASSWORD);

export function newSession() {
  const key = secret();
  if (!key) throw new Error("ADMIN_PASSWORD is not set");
  const expires = Date.now() + sessionDays * 86_400_000;
  return `${expires}.${signature(key, expires)}`;
}

function validSession(value: string | undefined) {
  const key = secret();
  if (!key || !value) return false;
  const [raw, sig] = value.split(".");
  const expires = Number(raw);
  if (!sig || !Number.isFinite(expires) || expires < Date.now()) return false;
  const expected = Buffer.from(signature(key, expires));
  const given = Buffer.from(sig);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export async function isAdmin() {
  return validSession((await cookies()).get(sessionCookie)?.value);
}

export function passwordMatches(input: string) {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return false;
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(input), hash(password));
}
