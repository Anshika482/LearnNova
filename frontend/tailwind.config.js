/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Core Editorial Ink & Canvas
        ink: '#181C22',
        navy: '#181C22',
        canvas: '#F6F7FA',
        surface: '#F6F7FA',
        ivory: '#FAF9F6',
        // Warm Terracotta-Coral editorial accent (logo cap, subtle badges)
        coral: {
          50: '#FDF3EF',
          100: '#FBE6DC',
          200: '#F4CCB9',
          500: '#D95D39',
          600: '#C44E2D',
        },
        // Pastel Showcase Surfaces (inspired by reference, refined & crisp)
        periwinkle: {
          50: '#F4F5FD',
          100: '#E8ECFB',
          200: '#D5DCF7',
        },
        sage: {
          50: '#F2F8F6',
          100: '#E2F0EC',
          200: '#C9E2DB',
        },
        sand: {
          50: '#FCF8F4',
          100: '#F8EFE6',
          200: '#F0DEC9',
        },
        // Professional Brand Accent (Deep Cobalt-Indigo)
        indigo: {
          50: '#EEF2FF',
          100: '#E0E7FF',
          200: '#C7D2FE',
          500: '#4F6BED',
          600: '#3B5BDB',
          700: '#314CC0',
        },
        violet: {
          50: '#F5F3FF',
          100: '#EDE9FE',
          600: '#6D48D9',
          700: '#5B39BF',
        },
        lavender: '#EFEBFD',
        teal: {
          50: '#EFF9F7',
          100: '#D7F1EC',
          600: '#0F766E',
          700: '#0D615B',
        },
        cyan: {
          50: '#ECFAFD',
          500: '#0E9CB6',
          600: '#0B7F94',
          700: '#096A7C',
          800: '#0A5563',
        },
        slate: {
          50: '#F8F9FB',
          100: '#F0F2F6',
          200: '#E2E6ED',
          300: '#CDD3DE',
          400: '#939DAE',
          500: '#5F697A',
          600: '#475061',
          700: '#343C4A',
          800: '#232833',
          900: '#181C22',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 6px 24px rgba(24, 28, 34, 0.055)',
        card: '0 2px 10px rgba(24, 28, 34, 0.035)',
        elevated: '0 14px 36px rgba(24, 28, 34, 0.09)',
        pill: '0 2px 12px rgba(24, 28, 34, 0.05)',
      },
    },
  },
  plugins: [],
};
