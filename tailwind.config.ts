import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        zamrud: {
          50: '#ecfdf5', 100: '#d1fae5', 200: '#a7f3d0', 300: '#6ee7b7',
          400: '#34d399', 500: '#10b981', 600: '#059669', 700: '#047857',
          800: '#065f46', 900: '#064e3b', 950: '#022c22',
        },
        emas: { 300: '#f3d37a', 400: '#e8bd48', 500: '#d4a017', 600: '#b8860b' },
        kertas: '#f7f5ef',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        arab: ['Amiri', 'Scheherazade New', 'serif'],
      },
      keyframes: {
        'ring-pop': {
          '0%': { transform: 'scale(1)' },
          '40%': { transform: 'scale(1.1)' },
          '100%': { transform: 'scale(1)' },
        },
      },
      animation: {
        'ring-pop': 'ring-pop 600ms ease-out',
      },
    },
  },
  plugins: [],
} satisfies Config;
