import type { Config } from "tailwindcss";

export default {
  content: ["./client/src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      spacing: {
        4: "1rem",
        5: "1.25rem",
        8: "2rem",
        9: "2.25rem",
        10: "2.5rem",
        12: "3rem",
        16: "4rem",
        32: "8rem",
        44: "11rem",
      },
    },
  },
  plugins: [],
} satisfies Config;
