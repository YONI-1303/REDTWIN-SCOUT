import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "OfferShield | Check before you trust",
  description: "An explainable AI-assisted checker for opportunities, jobs, events, deals, messages and links."
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}