import { Hero } from "@/components/sections/hero";
import { StackSection } from "@/components/sections/stack";
import { WorkSection } from "@/components/sections/work";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        <StackSection />
        <WorkSection />
      </main>
      <SiteFooter />
    </>
  );
}
