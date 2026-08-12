/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,ts,jsx,tsx}', './components/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eefaf3',
          100: '#d6f2e1',
          500: '#0f9d68',
          600: '#0c7f54',
          700: '#0a6644',
        },
      },
    },
  },
  plugins: [],
};
