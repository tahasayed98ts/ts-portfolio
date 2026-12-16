import Link from "next/link";
import { PrivacyChoicesButton } from "@/components/analytics/tracker";
import { Asset } from "@/components/ui/asset";
import { Logo } from "@/components/ui/logo";
import { SocialIcon } from "@/components/ui/social-icon";
import { footer, socials } from "@/content/site";

function ColumnHeading({ children, className }: { children: string; className?: string }) {
  return (
    <div className={className}>
      <div className="flex items-center gap-2.5">
        {/* 20×2 line from the design, turned vertical */}
        <div className="flex h-5 w-0 items-center justify-center">
          <Asset src="/figma/footer-heading-line.svg" width={20} height={2} className="shrink-0 rotate-90" />
        </div>
        <h2 className="text-sm font-medium leading-5 text-fg">{children}</h2>
      </div>
    </div>
  );
}

/** Site footer (Figma "Footer"). The contact anchor is the "Let's talk" section above it. */
export function SiteFooter() {
  return (
    <footer className="relative isolate overflow-hidden bg-black">
      {/* Soft light along the top edge (Figma "Lights") */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-0 h-34.5 w-204.75 -translate-x-1/2 opacity-80"
        style={{
          background: "radial-gradient(409.5px 69px at 50% 0, rgb(255 255 255 / 0.05), rgb(255 255 255 / 0))",
        }}
      >
        <Asset src="/figma/footer-glow-line.png" width={819} height={1} className="absolute left-0 top-0" />
      </div>

      <div className="flex flex-col gap-12 rounded-t-[30px] px-6 py-16 backdrop-blur-[30px] md:flex-row md:items-start md:justify-between md:gap-8 md:px-24 md:py-24">
        <Logo className="self-start" />

        <div className="grid w-full max-w-180 grid-cols-2 gap-y-8 sm:grid-cols-4 md:flex md:flex-1 md:items-start md:justify-between">
          {footer.columns.map((column) => (
            <nav key={column.title} aria-label={column.title} className="flex flex-col items-start">
              <ColumnHeading className="py-2.5 pl-2.5 pr-5">{column.title}</ColumnHeading>
              {column.links.map((link) => {
                const external = /^https?:\/\//.test(link.href);
                return (
                  <a
                    key={link.label}
                    href={link.href}
                    {...(external && { target: "_blank", rel: "noopener noreferrer" })}
                    className="rounded-[10px] px-5 py-2.5 text-[13px] leading-5 text-fg-secondary outline-none transition-colors hover:text-fg focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    {link.label}
                    {external && <span className="sr-only"> (opens in a new tab)</span>}
                  </a>
                );
              })}
            </nav>
          ))}

          <div className="flex flex-col items-start gap-4">
            <ColumnHeading className="py-2.5 pr-5">{footer.socialTitle.toUpperCase()}</ColumnHeading>
            <ul className="flex items-start gap-2.5">
              {socials.map((social) => (
                <li key={social.label}>
                  <a
                    href={social.href}
                    aria-label={social.label}
                    target="_blank"
                    rel="noreferrer"
                    className="flex size-9 items-center justify-center rounded-4xl border border-line bg-container p-1.5 opacity-60 shadow-glass-sm backdrop-blur-[10px] outline-none transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <SocialIcon name={social.icon} />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-line px-6 py-5 md:px-24">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px] leading-5 text-fg-secondary">
          <p>{footer.copyright}</p>
          <Link href="/privacy" className="outline-none transition-colors hover:text-fg focus-visible:ring-2 focus-visible:ring-accent">
            Privacy
          </Link>
          <PrivacyChoicesButton className="outline-none transition-colors hover:text-fg focus-visible:ring-2 focus-visible:ring-accent" />
        </div>
        <a
          href="#top"
          aria-label="Back to top"
          className="flex size-11 shrink-0 items-center justify-center rounded-4xl border border-line bg-container p-1.5 outline-none transition-colors hover:border-white/30 focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Asset src="/figma/arrow-up.svg" width={24} height={24} />
        </a>
      </div>
    </footer>
  );
}
