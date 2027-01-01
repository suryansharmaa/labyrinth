export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["Unbounded Variable", "Unbounded", "sans-serif"],
        serif: ["Instrument Serif", "Georgia", "serif"],
        sans: ["Outfit Variable", "Outfit", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono Variable", "JetBrains Mono", "monospace"],
      },
    },
  },
  plugins: [],
};
