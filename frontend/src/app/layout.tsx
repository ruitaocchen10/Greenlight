import type { Metadata } from "next";
import { Overpass } from "next/font/google";
import "./globals.css";

// Overpass is drawn from the lettering on US road signs.
const overpass = Overpass({ variable: "--font-overpass", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Permit Path ATL",
  description:
    "Find out which government controls your lot, which permits your project needs, what it costs and who to call.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={overpass.variable}>
      <body>{children}</body>
    </html>
  );
}
