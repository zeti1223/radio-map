/** @type {import('tailwindcss').Config} */
export default {
  theme: {
    extend: {
      colors: {
        bg: {
          DEFAULT: "#f4f5f7",
          dark: "#14171c",
        },
        surface: {
          DEFAULT: "#ffffff",
          dark: "#1d2128",
        },
        ink: {
          DEFAULT: "#1b1f24",
          dark: "#e8eaed",
        },
        muted: {
          DEFAULT: "#667085",
          dark: "#98a2b3",
        },
        line: {
          DEFAULT: "#dde1e7",
          dark: "#2c323c",
        },
        accent: {
          DEFAULT: "#e8590c",
          dark: "#ff922b",
        },
        danger: "#e03131",
        success: "#2f9e44",
      },
      fontFamily: {
        sans: ["system-ui", "-apple-system", '"Segoe UI"', "sans-serif"],
      },
    },
  },
};
