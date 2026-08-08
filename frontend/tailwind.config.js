/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#f2f6ff",
          100: "#e6edff",
          500: "#4f63d6",
          600: "#3d4fc0",
          700: "#323fa0",
        },
      },
    },
  },
  plugins: [],
};
