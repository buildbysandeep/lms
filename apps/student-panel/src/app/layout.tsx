import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Manrope } from "next/font/google";
import { Toaster } from "sonner";
import { fontRoles, googleFontSubsets, studentRootMetadata } from "@lms/config";
import "./globals.css";

const inter = Inter({
  subsets: [...googleFontSubsets],
  variable: fontRoles.body.cssVariable,
  display: "swap",
});
const manrope = Manrope({
  subsets: [...googleFontSubsets],
  variable: fontRoles.headline.cssVariable,
  display: "swap",
});
const jetbrainsMono = JetBrains_Mono({
  subsets: [...googleFontSubsets],
  variable: fontRoles.mono.cssVariable,
  display: "swap",
});

export const metadata: Metadata = studentRootMetadata;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${manrope.variable} ${jetbrainsMono.variable}`}
    >
      <body className="bg-background font-body text-on-surface min-h-screen antialiased">
        {children}
        <Toaster position="top-right" richColors closeButton />
      </body>
    </html>
  );
}
