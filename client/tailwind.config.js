/** @type {import('tailwindcss').Config} */
export default {
  theme: {
    extend: {
      colors: {
        bg: {
          dark: "oklch(0.1 0.02 223)",
          DEFAULT: "oklch(0.15 0.02 223)",
          light: "oklch(0.2 0.02 223)",
        },
        text: {
          DEFAULT: "oklch(0.96 0.04 223)",
          muted: "oklch(0.76 0.04 223)",
        },
        highlight: "oklch(0.5 0.04 223)",
        border: {
          DEFAULT: "oklch(0.4 0.04 223)",
          muted: "oklch(0.3 0.04 223)",
        },
        primary: "oklch(0.76 0.1 223)",
        secondary: "oklch(0.76 0.1 43)",
        danger: "oklch(0.7 0.05 30)",
        warning: "oklch(0.7 0.05 100)",
        success: "oklch(0.7 0.05 160)",
        info: "oklch(0.7 0.05 260)",
      },
      fontFamily: {
        sans: ["system-ui", "-apple-system", '"Segoe UI"', "sans-serif"],
      },
    },
  },
};
