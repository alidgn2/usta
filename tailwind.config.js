/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          50: '#f0f7f4',
          100: '#dcebe3',
          200: '#bbd7c9',
          300: '#8fbba6',
          400: '#5e9880',
          500: '#3f7a63',
          600: '#2e6150',
          700: '#264e41',
          800: '#1f3f35',
          900: '#163028',
          950: '#0d1f1a',
        },
        sand: {
          50: '#fbf8f3',
          100: '#f5ede0',
          200: '#ead9c1',
          300: '#dcbd9c',
          400: '#ce9b71',
          500: '#c08454',
          600: '#a96b46',
          700: '#8b5238',
          800: '#6f4330',
          900: '#57382a',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(16, 48, 40, 0.06), 0 1px 2px rgba(16, 48, 40, 0.04)',
        'card-hover': '0 8px 24px rgba(16, 48, 40, 0.08), 0 2px 6px rgba(16, 48, 40, 0.05)',
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out',
        'slide-up': 'slideUp 0.35s ease-out',
        'scale-in': 'scaleIn 0.2s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.96)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
      },
    },
  },
  plugins: [],
};
