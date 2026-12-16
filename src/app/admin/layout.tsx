import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Visits dashboard",
  robots: { index: false, follow: false },
};

/* Every dashboard page reads the sign-in cookie and live data, so none of it can be instant. */
export const instant = false;

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <div className="min-h-dvh bg-[#07070b] px-4 py-8 text-fg md:px-8">{children}</div>;
}
