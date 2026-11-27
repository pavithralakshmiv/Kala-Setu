/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        terracotta: { DEFAULT: '#783D2D', 50: '#FBF3F0', 100: '#F4E1DA', 200: '#E6BFB1', 300: '#D19782', 400: '#B2705A', 500: '#945041', 600: '#783D2D', 700: '#613124', 800: '#4A261C', 900: '#331A13' },
        sand: { DEFAULT: '#E9D8BE', 50: '#FAF6EE', 100: '#F3EADA', 200: '#E9D8BE', 300: '#DDC4A0', 400: '#CBA77A' },
        ivory: { DEFAULT: '#F7F0E5', dark: '#EFE4D2' },
        forest: { DEFAULT: '#344B3A', 50: '#EEF3EF', 100: '#D6E2D9', 600: '#344B3A', 700: '#283B2D', 800: '#1D2B21' },
        gold: { DEFAULT: '#C18A4A', 50: '#FBF5EC', 100: '#F4E5CF', 600: '#A8733A', 700: '#8A5C2D' },
        ink: '#2B1E19',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 6px 24px -10px rgba(120,61,45,.25)',
        lift: '0 18px 40px -18px rgba(120,61,45,.40)',
      },
      borderRadius: { arch: '999px 999px 18px 18px' },
    },
  },
  plugins: [],
}
