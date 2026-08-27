module.exports = {
  purge: ['./src/**/*.{js,jsx,ts,tsx}', './public/index.html'],
  darkMode: false,
  theme: {
    extend: {
      colors: {
        ink: '#1C1917',
        paper: '#E8E4D9',
        'olive-deep': '#1F2A1C',
        sap: '#3F6B4D',
        mustard: '#D4A017',
        canal: '#2F5D62',
        dust: '#8B8378',
        alert: '#B45309',
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        sans: ['IBM Plex Sans', 'system-ui', 'sans-serif'],
        mono: ['IBM Plex Mono', 'ui-monospace', 'monospace'],
      },
    },
  },
  variants: {
    extend: {},
  },
  plugins: [],
};
