import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { YuSi } from "@/components/yusi/yusi";
import { profile } from "@/content/site";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

/* Only the Projects section uses it, well below the fold, so it isn't preloaded. */
const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  preload: false,
});

export const metadata: Metadata = {
  title: `${profile.name} — ${profile.role}`,
  description: profile.summary,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${inter.variable} ${jakarta.variable} antialiased`}>
      {/* Extensions such as Grammarly add attributes to <body> before React hydrates. This only
          ignores mismatches on <body>'s own attributes; the page inside is still checked. */}
      <body className="min-h-dvh bg-black font-sans text-fg" suppressHydrationWarning>
        {children}
        {/* The site guide: floats beside the page, explains it, and opens a chat. */}
        <YuSi />
      </body>
    </html>
  );
}
