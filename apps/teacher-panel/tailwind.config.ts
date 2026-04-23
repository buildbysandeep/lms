import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";
import preset from "@lms/ui/tailwind-preset";

const config: Config = {
  presets: [preset as Config],
  content: [
    "./src/**/*.{ts,tsx}",
    "../../packages/ui/src/**/*.{ts,tsx}",
  ],
  plugins: [tailwindcssAnimate],
};

export default config;
