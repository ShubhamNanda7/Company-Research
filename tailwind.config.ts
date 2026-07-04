import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0B1220",
        panel: "#101A2E",
        panel2: "#0D1626",
        border: "#22304A",
        amber: "#E8A93B",
        amberdim: "#8A6A2C",
        teal: "#3FB6A8",
        ivory: "#E7ECF5",
        muted: "#8B96AC",
        danger: "#D9614F",
      },
      fontFamily: {
        display: ["var(--font-display)", "serif"],
        body: ["var(--font-body)", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      backgroundImage: {
        grain: "radial-gradient(circle at 1px 1px, rgba(231,236,245,0.035) 1px, transparent 0)",
      },
    },
  },
  plugins: [],
};
export default config;
