import { profile } from "@/content/site";
import { cn } from "@/lib/cn";

/** Four-point star mark — a placeholder until you have your own logo. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn("size-6 shrink-0 fill-white", className)}>
      <path d="M12 1.5c.9 5.6 4.9 9.6 10.5 10.5-5.6.9-9.6 4.9-10.5 10.5-.9-5.6-4.9-9.6-10.5-10.5C7.1 11.1 11.1 7.1 12 1.5Z" />
      <circle cx="19" cy="5" r="1.4" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <a
      href="#top"
      className={cn(
        "flex items-center gap-1 rounded-md p-1 outline-none focus-visible:ring-2 focus-visible:ring-accent",
        className,
      )}
    >
      <LogoMark />
      <span className="text-lg font-bold tracking-[-0.9px] text-fg">{profile.name}</span>
    </a>
  );
}
