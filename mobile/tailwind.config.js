/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx}', './src/**/*.{js,jsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        brand: { 50: '#eef6ff', 100: '#d9eaff', 500: '#3478f6', 600: '#2463d5', 700: '#1f4fa8' },
        ink: { 900: '#172033', 600: '#596579', 400: '#98a2b3' },
        surface: '#f6f8fc',
      },
      borderRadius: { card: '20px' },
      fontFamily: { sans: ['System'] },
    },
  },
  plugins: [],
};
