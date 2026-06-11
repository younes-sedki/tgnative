/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './components/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        background: '#0F0F0F',
        surface: '#1A1A1A',
        border: '#2A2A2A',
        accent: '#2AABEE',
        'text-primary': '#FFFFFF',
        'text-secondary': '#8B8B8B',
        danger: '#FF453A',
        success: '#32D74B',
      },
    },
  },
  plugins: [],
};
