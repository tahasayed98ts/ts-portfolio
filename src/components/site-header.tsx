import { GlassPill } from "@/components/ui/buttons";
import { Logo } from "@/components/ui/logo";
import { navLinks, profile } from "@/content/site";

/** Frosted top bar (Figma "Navigation Menu"). */
export function SiteHeader() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 flex justify-center border-b border-line bg-black/10 p-1.5 backdrop-blur-[10px]">
      <div className="flex w-full max-w-[768px] items-center justify-between px-2 md:px-0">
        <div className="flex items-center gap-5">
          <Logo />
          <nav aria-label="Main" className="hidden items-start gap-2.5 sm:flex">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="rounded-full px-4 py-1.5 text-sm font-medium leading-5 text-fg outline-none transition-colors hover:bg-white/[0.06] focus-visible:ring-2 focus-visible:ring-accent"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-2.5">
          <a
            href={profile.resumeUrl}
            className="hidden rounded-full px-4 py-1.5 text-sm font-medium leading-5 text-fg outline-none transition-colors hover:bg-white/[0.06] focus-visible:ring-2 focus-visible:ring-accent sm:block"
          >
            Résumé
          </a>
          <GlassPill href="#contact" className="text-sm">
            Let&apos;s talk
          </GlassPill>
        </div>
      </div>
    </header>
  );
}
