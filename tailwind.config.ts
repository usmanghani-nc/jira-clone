import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        jira: {
          primary: "#0052CC",
          "primary-hover": "#0747A6",
          ink: "#172B4D",
          muted: "#5E6C84",
          border: "#DFE1E6",
          surface: "#FFFFFF",
          canvas: "#F4F5F7",
          sidebar: "#FAFBFC",
          hover: "#EBECF0",
          nav: "#0747A6",
          success: "#00875A",
          warning: "#FF8B00",
          danger: "#DE350B",
        },
      },
      boxShadow: {
        card: "0 1px 1px rgba(9, 30, 66, 0.25), 0 0 1px rgba(9, 30, 66, 0.31)",
      },
    },
  },
  plugins: [],
};
export default config;
