module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ground: "#0a0a0a",
        blood: "#dc1f3a",
        flare: "#f4475f",
        bone: "#e8e4de",
        ash: "#9a9a9a",
      },
      fontFamily: {
        display: ["Anton", "Impact", "sans-serif"],
        mono: ["OpenMono", "Menlo", "Consolas", "monospace"],
      },
    },
  },
  plugins: [],
}
