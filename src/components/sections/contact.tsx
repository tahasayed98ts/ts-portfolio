import { LockScreenPhone } from "@/components/sections/lock-screen-phone";
import { contactSection } from "@/content/site";

/**
 * "Let's talk", the contact anchor. A phone below the heading wakes up as it scrolls into view
 * and three notifications arrive, one per channel; each notification is the link.
 */
export function ContactSection() {
  const { titleLead, titleRest, intro, notifications } = contactSection;

  return (
    <section
      id="contact"
      aria-labelledby="contact-title"
      className="relative isolate overflow-hidden px-6 pb-[clamp(96px,11vw,160px)] pt-[clamp(88px,10vw,140px)]"
    >
      <div className="mx-auto flex max-w-[640px] flex-col items-center gap-5 text-center">
        <h2
          id="contact-title"
          className="text-balance text-[clamp(38px,9vw,60px)] font-medium leading-[1.21] tracking-[-0.05em] text-fg lg:tracking-[-3px]"
        >
          {titleLead} <span className="block text-fg-tertiary">{titleRest}</span>
        </h2>
        <p className="max-w-[46ch] text-pretty text-base leading-6 text-fg-secondary">{intro}</p>
      </div>

      <LockScreenPhone
        notifications={notifications}
        className="mx-auto mt-14 w-[min(100%,360px)] md:mt-16 md:w-[clamp(340px,calc((100svh-96px)*0.4735),420px)]"
      />
    </section>
  );
}
