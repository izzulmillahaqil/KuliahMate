/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx}', './src/**/*.{js,jsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        brand: { 50: '#eff6ff', 100: '#dbeafe', 500: '#2563eb', 600: '#1d4ed8', 700: '#1e40af' },
        navy: '#172554',
        ink: { 900: '#172554', 600: '#475569', 400: '#94a3b8' },
        surface: '#f7f9fc',
      },
      borderRadius: { card: '20px' },
      fontFamily: { sans: ['System'] },
    },
  },
  plugins: [],
};
