/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "Segoe UI", "Arial", "sans-serif"]
      },
      colors: {
        ink: "#111111",
        paper: "#ffffff",
        mist: "#f6f6f3",
        line: "#deded8",
        accent: "#0f766e"
      },
      boxShadow: {
        soft: "0 14px 40px rgba(17, 17, 17, 0.08)"
      }
    }
  },
  plugins: []
};
