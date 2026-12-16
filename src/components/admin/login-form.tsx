"use client";

import { useActionState } from "react";
import { login, type LoginState } from "@/app/admin/actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  return (
    <form action={action} className="mx-auto mt-[18vh] flex w-full max-w-90 flex-col gap-4 rounded-2xl border border-line bg-white/3 p-6">
      <div>
        <h1 className="text-lg font-semibold text-fg">Visits dashboard</h1>
        <p className="mt-1 text-sm text-fg-tertiary">Enter your dashboard password.</p>
      </div>
      <label className="flex flex-col gap-1.5 text-sm text-fg-secondary">
        Password
        <input
          type="password"
          name="password"
          required
          autoFocus
          autoComplete="current-password"
          className="rounded-xl border border-line bg-black px-3.5 py-2.5 text-fg outline-none focus:border-accent"
        />
      </label>
      {state.error && (
        <p role="alert" className="text-sm text-[#ff8a80]">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-accent px-4 py-2.5 text-sm font-medium text-white outline-none transition-colors hover:bg-accent-strong focus-visible:ring-2 focus-visible:ring-white disabled:opacity-60"
      >
        {pending ? "Checking…" : "Open dashboard"}
      </button>
    </form>
  );
}
