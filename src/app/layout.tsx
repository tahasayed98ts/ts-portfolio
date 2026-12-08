import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { profile } from "@/content/site";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: `${profile.name} — ${profile.role}`,
  description: profile.summary,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${inter.variable} antialiased`}>
      {/* Extensions such as Grammarly add attributes to <body> before React hydrates. This only
          ignores mismatches on <body>'s own attributes; the page inside is still checked. */}
      <body className="min-h-dvh bg-black font-sans text-fg" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
