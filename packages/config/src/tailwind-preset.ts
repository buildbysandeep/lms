import type { Config } from "tailwindcss";
import { tailwindColors } from "./colors.js";
import { fontRoles } from "./fonts.js";

export const lmsTailwindPreset: Partial<Config> = {
  darkMode: "class",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: { "2xl": "1400px" },
    },
    extend: {
      fontFamily: {
        headline: [...fontRoles.headline.stack],
        body: [...fontRoles.body.stack],
        label: [...fontRoles.label.stack],
        sans: [...fontRoles.body.stack],
        mono: [...fontRoles.mono.stack],
      },
      borderRadius: {
        DEFAULT: "0.25rem",
        lg: "0.5rem",
        xl: "0.75rem",
        "2xl": "1rem",
      },
      colors: { ...tailwindColors },
      boxShadow: {
        panel: "0 24px 48px -32px rgba(18, 28, 40, 0.18)",
        soft: "0 6px 16px -12px rgba(18, 28, 40, 0.2)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
};
