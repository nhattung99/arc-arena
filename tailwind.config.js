/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Space Grotesk"', 'DM Sans', 'sans-serif'],
        body: ['"DM Sans"', 'sans-serif'],
      },
      colors: {
        ink: '#1b2552',
        sky: '#7cc8ff',
        sun: '#ffd25e',
        coral: '#ff6b7a',
        mint: '#5fe3a1',
        grape: '#a58bff',
        cream: '#fff7e6',
      },
    },
  },
  plugins: [],
}
