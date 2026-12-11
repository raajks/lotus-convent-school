/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        lotus: {
          navy: '#1E3A8A',
          navyDark: '#0F2152',
          navyLight: '#2B4CB3',
          gold: '#F59E0B',
          goldDark: '#D97706',
          rose: '#E11D48',
          slate: '#F8FAFC',
        },
      },
      fontFamily: {
        sans: ['"Trebuchet MS"', '"Fira Sans"', '"Lucida Sans Unicode"', '"Lucida Grande"', 'sans-serif'],
        serif: ['"Trebuchet MS"', '"Fira Sans"', '"Lucida Sans Unicode"', '"Lucida Grande"', 'sans-serif'],
        display: ['"Trebuchet MS"', '"Fira Sans"', '"Lucida Sans Unicode"', '"Lucida Grande"', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
