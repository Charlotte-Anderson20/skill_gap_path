import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Skill Gap Pathfinder | Codyza",
  description: "Turn your current skills into a clear learning path.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}