/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'theme-background': 'var(--color-background)',
        'theme-surface': 'var(--color-surface)',
        'theme-border': 'var(--color-border)',
        'theme-text': 'var(--color-text)',
        'theme-primary': 'var(--color-primary)',
      },
    },
  },
  plugins: [],
}
