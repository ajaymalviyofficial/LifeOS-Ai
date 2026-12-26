/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        background: '#090D16',
        card: '#111827',
        'card-elevated': '#161F30',
        border: '#1F2937',
        primary: {
          DEFAULT: '#22C55E',
          foreground: '#052E16',
        },
        secondary: {
          DEFAULT: '#38BDF8',
          foreground: '#082F49',
        },
        foreground: '#F9FAFB',
        muted: {
          DEFAULT: '#1F2937',
          foreground: '#9CA3AF',
        },
        destructive: {
          DEFAULT: '#EF4444',
          foreground: '#FEF2F2',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
