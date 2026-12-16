"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { isAdmin, newSession, passwordMatches, sessionCookie, sessionDays } from "@/lib/admin/auth";
import { ownerCookie } from "@/lib/track/types";

const secure = process.env.NODE_ENV === "production";
const ownerCookieOptions = { path: "/", maxAge: 365 * 86_400, sameSite: "lax", secure } as const;

/* Slows down password guessing: 5 wrong tries per address, then a 15-minute wait. */
const failures = new Map<string, { count: number; until: number }>();

export type LoginState = { error?: string };

export async function login(_state: LoginState, form: FormData): Promise<LoginState> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const entry = failures.get(ip);
  if (entry && entry.count >= 5 && entry.until > Date.now()) {
    return { error: "Too many wrong tries. Wait 15 minutes and try again." };
  }
  if (!process.env.ADMIN_PASSWORD) {
    return { error: "ADMIN_PASSWORD isn't set in Vercel yet. Add it, then redeploy." };
  }

  const password = String(form.get("password") ?? "");
  if (!passwordMatches(password)) {
    const count = (entry && entry.until > Date.now() ? entry.count : 0) + 1;
    failures.set(ip, { count, until: Date.now() + 15 * 60_000 });
    await new Promise((resolve) => setTimeout(resolve, 700));
    return { error: "That password isn't right." };
  }

  failures.delete(ip);
  const jar = await cookies();
  jar.set(sessionCookie, newSession(), {
    path: "/",
    maxAge: sessionDays * 86_400,
    httpOnly: true,
    sameSite: "strict",
    secure,
  });
  // Signing in also stops this browser's visits from being recorded.
  jar.set(ownerCookie, "1", ownerCookieOptions);
  redirect("/admin");
}

export async function logout() {
  (await cookies()).delete(sessionCookie);
  redirect("/admin");
}

/** Whether this browser's own visits are left out of the records. */
export async function setOwnerBrowser(form: FormData) {
  if (!(await isAdmin())) redirect("/admin");
  const jar = await cookies();
  if (form.get("exclude") === "1") jar.set(ownerCookie, "1", ownerCookieOptions);
  else jar.delete(ownerCookie);
  const back = String(form.get("back") ?? "");
  redirect(/^\/admin(\/|\?|$)/.test(back) ? back : "/admin");
}
