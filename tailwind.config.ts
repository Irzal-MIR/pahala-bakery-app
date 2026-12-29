import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: { sans: ["var(--font-jakarta)", "system-ui", "sans-serif"] },
      colors: {
        pahala: {
          green: "#00A859",
          "green-dark": "#00844a",
          "green-soft": "#e6f6ee",
          orange: "#F58634",
          "orange-soft": "#fff1e6",
          indigo: "#3B3F96",
          ink: "#0c2a21",
          night: "#0a1f19",
          mist: "#f3f7f5",
        },
      },
    },
  },
  plugins: [],
};
export default config;
