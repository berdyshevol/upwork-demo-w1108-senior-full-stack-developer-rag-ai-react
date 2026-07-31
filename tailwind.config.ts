import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        acme: {
          50: "#f4f7ff",
          100: "#e7edff",
          500: "#4f5df6",
          600: "#3f4bd6",
          700: "#333eae",
        },
      },
    },
  },
  plugins: [],
};

export default config;
