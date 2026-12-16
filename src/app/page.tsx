import { ContactSection } from "@/components/sections/contact";
import { Craft } from "@/components/sections/craft";
import { Hero } from "@/components/sections/hero";
import { Intro } from "@/components/sections/intro";
import { ProjectsSection } from "@/components/sections/projects";
import { StackSection } from "@/components/sections/stack";
import { WorkSection } from "@/components/sections/work";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Tracker } from "@/components/analytics/tracker";
import { YuSi } from "@/components/yusi/yusi";
import { contact, profile } from "@/content/site";

/** Who the site is about, for search engines and AI answers (schema.org Person). */
const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: profile.fullName,
  jobTitle: profile.role,
  description: profile.summary,
  sameAs: [contact.linkedin.href, contact.github.href],
};

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        <Intro />
        <Hero />
        <Craft />
        <StackSection />
        <ProjectsSection />
        <WorkSection />
        <ContactSection />
      </main>
      <SiteFooter />
      {/* The site guide: floats beside the page, explains it, and opens a chat. */}
      <YuSi />
      {/* Records the visit, if the visitor allows it (see /privacy). */}
      <Tracker />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd).replace(/</g, "\\u003c") }}
      />
    </>
  );
}
