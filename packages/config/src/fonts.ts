export const fontRoles = {
  headline: {
    tailwindClass: "font-headline",
    googleName: "Manrope",
    cssVariable: "--font-headline",
    stack: ["var(--font-headline)", "Manrope", "system-ui", "sans-serif"],
  },
  body: {
    tailwindClass: "font-body",
    googleName: "Inter",
    cssVariable: "--font-body",
    stack: ["var(--font-body)", "Inter", "system-ui", "sans-serif"],
  },
  label: {
    tailwindClass: "font-label",
    googleName: "Inter",
    cssVariable: "--font-body",
    stack: ["var(--font-body)", "Inter", "system-ui", "sans-serif"],
  },
  action: {
    tailwindClass: "font-headline",
    googleName: "Manrope",
    cssVariable: "--font-headline",
    stack: ["var(--font-headline)", "Manrope", "system-ui", "sans-serif"],
  },
  mono: {
    tailwindClass: "font-mono",
    googleName: "JetBrains Mono",
    cssVariable: "--font-mono",
    stack: ["var(--font-mono)", "JetBrains Mono", "ui-monospace", "monospace"],
  },
} as const;

export const googleFontSubsets = ["latin"] as const;
