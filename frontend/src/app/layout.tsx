import type { Metadata } from "next";
import { Hanken_Grotesk } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import { Sidebar } from "./sidebar";

const text = Hanken_Grotesk({ variable: "--font-hanken-grotesk", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Permit Path ATL",
  description:
    "Plan a deck, garage or fence with an agent that reads your city's own permit rules and keeps your project on track.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={text.variable}>
      <body className="flex h-dvh flex-col bg-page md:flex-row">
        <Suspense fallback={<div className="on-navy h-14 shrink-0 md:h-auto md:w-60" />}>
          <Sidebar />
        </Suspense>
        <div className="min-h-0 min-w-0 flex-1">{children}</div>
      </body>
    </html>
  );
}
