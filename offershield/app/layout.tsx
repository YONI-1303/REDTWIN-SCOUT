import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "OfferShield | Check before you trust",
  description: "An explainable AI-assisted checker for opportunities, jobs, events, deals, messages and links.",
  icons: { icon: "/offershield-logo.svg", shortcut: "/offershield-logo.svg", apple: "/offershield-logo.svg" }
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}