/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#0f172a',
          dark: '#0f172a',
          lighter: '#1e293b',
          light: '#334155',
          muted: '#475569',
          text: '#94a3b8',
        },
        slate: {
          DEFAULT: '#1e293b',
          light: '#334155',
          lighter: '#475569',
          muted: '#64748b',
          text: '#94a3b8',
        },
        indigo: {
          DEFAULT: '#6366f1',
          dark: '#4f46e5',
          light: '#eef2ff',
        },
        cyan: {
          DEFAULT: '#06b6d4',
          dark: '#0891b2',
          light: '#ecfeff',
        },
        success: {
          DEFAULT: '#10b981',
          light: '#d1fae5',
        },
        error: {
          DEFAULT: '#ef4444',
          light: '#fee2e2',
        },
        warning: {
          DEFAULT: '#f59e0b',
          light: '#fef3c7',
        },
      },
      fontFamily: {
        sans: ['system-ui', 'ui-sans-serif', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
      },
    },
  },
  plugins: [require('@tailwindcss/forms')],
};