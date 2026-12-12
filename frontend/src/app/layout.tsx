import type { Metadata } from "next";
import { Red_Hat_Display, Red_Hat_Text } from "next/font/google";
import Image from "next/image";
import { Suspense } from "react";
import framedHouse from "@/assets/framed-house.jpg";
import "./globals.css";
import { Rail } from "./rail";

const display = Red_Hat_Display({ variable: "--font-red-hat-display", subsets: ["latin"] });
const text = Red_Hat_Text({ variable: "--font-red-hat-text", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Permit Path ATL",
  description:
    "Plan a deck, garage or fence with an agent that reads your city's own permit rules and keeps your project on track.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable}`}>
      <body className="flex h-dvh flex-col-reverse bg-black sm:flex-row">
        <Suspense fallback={<div className="h-14 shrink-0 sm:h-auto sm:w-18" />}>
          <Rail />
        </Suspense>
        <div className="relative isolate min-h-0 min-w-0 flex-1 overflow-hidden bg-shade sm:rounded-l-3xl">
          {/* Photo by Orhan Pergel on Unsplash: https://unsplash.com/photos/NOrAipWq9j8 */}
          <Image
            src={framedHouse}
            alt=""
            fill
            preload
            placeholder="blur"
            sizes="100vw"
            className="-z-20 object-cover object-[35%_100%]"
          />
          {/* Dusk at the top, so white headings stay readable on the pale sky. */}
          <div className="absolute inset-0 -z-10 bg-linear-to-b from-[#3d2436]/85 via-[#5a2f3c]/45 to-transparent" />
          {children}
        </div>
      </body>
    </html>
  );
}
