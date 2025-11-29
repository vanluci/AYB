/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        minsu: {
          primary: '#0B3D2E',
          secondary: '#1E6B52',
          accent: '#2A9375',
          gold: '#D4AF37',
          surface: '#F8FAFC',
          dark: '#06281E'
        }
      },
      boxShadow: {
        'soft': '0 4px 12px -2px rgba(0,0,0,0.08)',
        'glass': '0 8px 32px -4px rgba(0,0,0,0.12)'
      },
      backdropBlur: {
        xs: '2px'
      },
      animation: {
        fadeSlide: 'fadeSlide 0.4s ease forwards'
      },
      keyframes: {
        fadeSlide: {
          '0%': { opacity: 0, transform: 'translateY(12px)' },
          '100%': { opacity: 1, transform: 'translateY(0)' }
        }
      }
    },
  },
  plugins: [],
}
