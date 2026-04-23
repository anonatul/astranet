/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Sora', 'system-ui', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', '"Fira Code"', 'monospace'],
      },
      colors: {
        /* ─── Warm surfaces ─── */
        cream: {
          DEFAULT: '#FAFAF8',
          50:  '#F5F5F0',
          100: '#EDEDEA',
          200: '#E8E8E2',
          300: '#D4D4CC',
        },
        /* ─── Dark cards (the Gilion effect) ─── */
        ink: {
          DEFAULT: '#0F0F12',
          50:  '#1A1A24',
          100: '#222230',
          200: '#2A2A3A',
          300: '#3A3A4A',
          400: '#4A4A5A',
          muted: '#6B6B76',
          faint: '#9E9EA8',
        },
        /* ─── Accent: Indigo ─── */
        accent: {
          DEFAULT: '#6366F1',
          50:  '#EEF2FF',
          100: '#E0E7FF',
          200: '#C7D2FE',
          300: '#A5B4FC',
          400: '#818CF8',
          500: '#6366F1',
          600: '#4F46E5',
          700: '#4338CA',
          800: '#3730A3',
          900: '#312E81',
        },
        /* ─── Severity ─── */
        severity: {
          critical: '#EF4444',
          high:     '#F97316',
          medium:   '#EAB308',
          low:      '#22C55E',
          info:     '#94A3B8',
        },
      },
      boxShadow: {
        'card':       '0 1px 3px rgba(0,0,0,0.04), 0 1px 2px rgba(0,0,0,0.03)',
        'card-hover': '0 8px 30px rgba(0,0,0,0.08), 0 2px 8px rgba(0,0,0,0.04)',
        'card-dark':  '0 8px 40px rgba(0,0,0,0.3)',
        'pill':       '0 1px 3px rgba(0,0,0,0.12)',
        'nav':        '0 1px 0px rgba(0,0,0,0.06)',
        'glow-accent':'0 0 40px rgba(99, 102, 241, 0.12)',
        'glow-soft':  '0 0 60px rgba(99, 102, 241, 0.06)',
      },
      animation: {
        'fade-in':    'fadeIn 0.4s ease-out',
        'slide-up':   'slideUp 0.5s ease-out',
        'float':      'float 6s ease-in-out infinite',
        'pulse-slow': 'pulse 3s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-12px)' },
        },
      },
    },
  },
  plugins: [],
};