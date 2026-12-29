/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: {
          main: "#080A10",
          card: "#111521",
          secondary: "#171D2B",
          elevated: "#1E2638",
        },
        brand: {
          royal: "#4169E1",
          electric: "#2563EB",
          glow: "rgba(65, 105, 225, 0.25)",
        },
        txt: {
          primary: "#FFFFFF",
          secondary: "#A1A8B8",
          muted: "#6B7280",
        },
        status: {
          success: "#22C55E",
          warning: "#F59E0B",
          error: "#EF4444",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
      },
      boxShadow: {
        "royal-sm": "0 4px 20px -4px rgba(65, 105, 225, 0.2)",
        "royal-md": "0 10px 35px -8px rgba(65, 105, 225, 0.28)",
        "card-dark": "0 12px 32px -12px rgba(0, 0, 0, 0.65)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "pulse-subtle": {
          "0%, 100%": { opacity: "0.7" },
          "50%": { opacity: "1" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.4s ease-out forwards",
        "pulse-subtle": "pulse-subtle 2.2s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
