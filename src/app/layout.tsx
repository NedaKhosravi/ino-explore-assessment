import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Providers } from "@/app/providers";
import { themeInitScript } from "@/shared/ui/theme-init";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ino Explore",
  description: "Discover creator content and products with Ino.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeInitScript }} /></head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
