import Link from "next/link";
import type { Metadata } from "next";
import { PrivacyChoicesButton } from "@/components/analytics/tracker";
import { profile } from "@/content/site";

export const metadata: Metadata = {
  title: `Privacy — ${profile.name}`,
  description: `What ${profile.fullName}'s site records about visits, and the choices you have.`,
};

const updated = "16 December 2026";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold text-fg">{title}</h2>
      {children}
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <main className="mx-auto flex max-w-170 flex-col gap-10 px-6 py-16 text-[15px] leading-7 text-fg-secondary md:py-24">
      <header className="flex flex-col gap-4">
        <Link href="/" className="self-start text-sm text-fg-tertiary transition-colors hover:text-fg">
          ← Back to the site
        </Link>
        <h1 className="text-3xl font-semibold tracking-tight text-fg md:text-4xl">Privacy</h1>
        <p>
          This is {profile.fullName}’s personal site. I keep a record of visits to see what people look at, which
          projects interest them and what they ask YuSi, so I can improve the site. This page explains what is
          recorded and the choices you have. Last updated {updated}.
        </p>
      </header>

      <Section title="Your choice">
        <p>
          On your first visit the site asks whether it may record your visit. Nothing about you is recorded until you
          answer, and both answers are equally fine. You can change your answer at any time:
        </p>
        <PrivacyChoicesButton className="self-start rounded-full border border-line bg-white/6 px-4 py-2 text-sm font-medium text-fg outline-none transition-colors hover:bg-white/12 focus-visible:ring-2 focus-visible:ring-accent" />
        <p className="text-sm text-fg-tertiary">The prompt then appears again on the home page.</p>
      </Section>

      <Section title="If you say yes">
        <ul className="list-disc space-y-1 pl-5">
          <li>the date and time of your visit and how long the page was open and visible;</li>
          <li>your IP address and the approximate location worked out from it (city, region, country);</li>
          <li>
            your device: phone, tablet or computer, its model when your browser shares it, the operating system and
            browser with their versions, screen size and language;
          </li>
          <li>where you came from (for example Google, LinkedIn or a direct link) and whether you have visited before;</li>
          <li>the sections you reached, how far you scrolled and the links you clicked on the site;</li>
          <li>the questions you ask YuSi, the site’s chat guide, and his answers.</li>
        </ul>
        <p>
          To recognise a returning visit, a random ID is kept in your browser’s storage. It is deleted if you change
          your answer to no.
        </p>
      </Section>

      <Section title="If you say no, or don’t answer">
        <p>
          Your visit is only counted, once, when you leave: the day, your country, the type of device and where you
          came from. No IP address, ID or activity is kept, and the count can’t be linked to you.
        </p>
      </Section>

      <Section title="Who sees it and where it is kept">
        <p>
          Only I see the records, in a password-protected dashboard. They are kept in a database run by Neon in the
          United States, on a site hosted by Vercel. Neither is allowed to use them for anything else. Nothing is
          sold, shared for advertising or used to follow you to other sites.
        </p>
        <p>
          YuSi’s typed questions are answered by Google Gemini, and Google may review them, so please don’t share
          personal information in the chat.
        </p>
      </Section>

      <Section title="How long it is kept">
        <p>Records are deleted automatically after 6 months.</p>
      </Section>

      <Section title="Your rights">
        <p>
          The site records your visit only with your consent, which you can withdraw at any time with the button
          above. You can also ask me for a copy of what was recorded about you, or ask me to correct or delete it, at{" "}
          <a href={`mailto:${profile.email}`} className="text-fg underline underline-offset-2 hover:text-accent">
            {profile.email}
          </a>
          . Mention roughly when you visited and from which device, since visits are not linked to names. You can
          also complain to the data protection authority where you live.
        </p>
      </Section>
    </main>
  );
}
