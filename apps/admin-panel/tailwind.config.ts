import type { Config } from "tailwindcss";
import { lmsTailwindPreset } from "@lms/config/tailwind-preset";
import tailwindcssAnimate from "tailwindcss-animate";

const config: Config = {
  presets: [lmsTailwindPreset as Config],
  content: [
    "./index.html",
    "./src/**/*.{ts,tsx}",
    "../../packages/ui/src/**/*.{ts,tsx}",
  ],
  plugins: [tailwindcssAnimate],
};

export default config;
