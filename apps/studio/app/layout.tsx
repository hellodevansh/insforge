import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Summon",
  description: "The app that contains every app."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
