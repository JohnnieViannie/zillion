import forms from '@tailwindcss/forms';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f4effd',
          100: '#e9defb',
          200: '#d3bdf7',
          300: '#b48ff0',
          400: '#8f57e6',
          500: '#6d27d4',
          600: '#4b0ba8',
          700: '#3f0990',
          800: '#330876',
          900: '#26065a',
          950: '#170338',
        },
        accent: {
          50: '#ecfaf7',
          100: '#d0f2ea',
          200: '#a3e4d6',
          300: '#6dcfbd',
          400: '#3cb3a0',
          500: '#1f9886',
          600: '#158779',
          700: '#136b61',
          800: '#13564f',
          900: '#124742',
        },
        peach: {
          50: '#fff6f2',
          100: '#ffeae0',
          200: '#ffd5c2',
          300: '#ffbc9f',
          400: '#ff9a6e',
          500: '#f97a45',
          600: '#e45d26',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'ui-sans-serif', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px 0 rgb(15 23 42 / 0.04), 0 1px 3px 0 rgb(15 23 42 / 0.06)',
        elevated: '0 10px 30px -12px rgb(38 6 90 / 0.25)',
      },
      keyframes: {
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'scale-in': {
          from: { opacity: '0', transform: 'translateY(8px) scale(0.98)' },
          to: { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'slide-in-right': { from: { transform: 'translateX(100%)' }, to: { transform: 'translateX(0)' } },
        'slide-in-left': { from: { transform: 'translateX(-100%)' }, to: { transform: 'translateX(0)' } },
      },
      animation: {
        'slide-in-left': 'slide-in-left 200ms ease-out',
        'fade-in': 'fade-in 150ms ease-out',
        'scale-in': 'scale-in 180ms ease-out',
        'slide-in-right': 'slide-in-right 220ms ease-out',
      },
    },
  },
  plugins: [forms({ strategy: 'class' })],
};
