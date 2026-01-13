/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}", "./content/**/*.{md,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["\"Space Grotesk\"", "sans-serif"],
        sans: ["\"IBM Plex Sans\"", "sans-serif"],
        mono: ["\"IBM Plex Mono\"", "monospace"],
      },
      colors: {
        background: "rgb(var(--bg))",
        foreground: "rgb(var(--fg))",
        muted: "rgb(var(--muted))",
        panel: "rgb(var(--panel))",
        accent: "rgb(var(--accent))",
        accent2: "rgb(var(--accent-2))",
        border: "rgb(var(--border))",
      },
      boxShadow: {
        glow: "0 0 0 1px rgb(var(--accent) / 0.25), 0 10px 30px -10px rgb(var(--accent) / 0.4)",
      },
    },
  },
  plugins: [require("@tailwindcss/typography")],
}
