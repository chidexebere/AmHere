import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "AmHere",
  description: "Inspect uploaded photos and videos for embedded location metadata.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
