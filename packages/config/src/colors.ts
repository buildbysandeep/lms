export const tailwindColors = {
  border: "hsl(var(--border) / <alpha-value>)",
  input: "hsl(var(--input) / <alpha-value>)",
  ring: "hsl(var(--ring) / <alpha-value>)",

  primary: "#004ac6",
  "primary-container": "#2563eb",
  "primary-fixed": "#dbe1ff",
  "primary-fixed-dim": "#b4c5ff",
  "on-primary": "#ffffff",
  "on-primary-container": "#eeefff",
  "on-primary-fixed": "#00174b",
  "on-primary-fixed-variant": "#003ea8",
  "inverse-primary": "#b4c5ff",

  secondary: "#006c49",
  "secondary-container": "#6cf8bb",
  "secondary-fixed": "#6ffbbe",
  "secondary-fixed-dim": "#4edea3",
  "on-secondary": "#ffffff",
  "on-secondary-container": "#00714d",
  "on-secondary-fixed": "#002113",
  "on-secondary-fixed-variant": "#005236",

  tertiary: "#784b00",
  "tertiary-container": "#996100",
  "tertiary-fixed": "#ffddb8",
  "tertiary-fixed-dim": "#ffb95f",
  "on-tertiary": "#ffffff",
  "on-tertiary-container": "#ffeedd",
  "on-tertiary-fixed": "#2a1700",
  "on-tertiary-fixed-variant": "#653e00",

  error: "#ba1a1a",
  "error-container": "#ffdad6",
  "on-error": "#ffffff",
  "on-error-container": "#93000a",

  background: "#f8f9ff",
  "on-background": "#121c28",

  surface: "#f8f9ff",
  "surface-dim": "#d1dbec",
  "surface-bright": "#f8f9ff",
  "surface-variant": "#d9e3f4",
  "surface-tint": "#0053db",
  "surface-container-lowest": "#ffffff",
  "surface-container-low": "#eef4ff",
  "surface-container": "#e5eeff",
  "surface-container-high": "#dfe9fa",
  "surface-container-highest": "#d9e3f4",
  "on-surface": "#121c28",
  "on-surface-variant": "#434655",

  outline: "#737686",
  "outline-variant": "#c3c6d7",
  "inverse-surface": "#27313e",
  "inverse-on-surface": "#eaf1ff",

  success: "#006c49",
  warning: "#996100",
  info: "#2563eb",
} as const;

export const brandGradients = {
  soulFrom: "#004ac6",
  soulTo: "#2563eb",
} as const;
