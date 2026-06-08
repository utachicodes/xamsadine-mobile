/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary: "#065f46",
        "primary-light": "#10b981",
        "primary-dark": "#064e3b",
        accent: "#d97706",
        background: "#faf7f0",
        surface: "#ffffff",
        muted: "#f5f5f4",
        "muted-foreground": "#78716c",
        border: "#e7e5e4",
        foreground: "#1c1917",
        "islamic-green": "#065f46",
        "islamic-gold": "#d97706",
      },
      fontFamily: {
        sans: ["Outfit_400Regular"],
        "sans-medium": ["Outfit_500Medium"],
        "sans-semibold": ["Outfit_600SemiBold"],
        "sans-bold": ["Outfit_700Bold"],
      },
    },
  },
  plugins: [],
};
