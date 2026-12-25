import type { Metadata } from "next";
import "leaflet/dist/leaflet.css";
import "./globals.css";
export const metadata: Metadata = { title: "REDTWIN SCOUT | Earth–Mars Terrain Explorer", description: "An explainable comparison of Earth terrain windows with Gale Crater on Mars." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
