import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        ccit: {
          green: '#65B82E',
          'green-dark': '#4E9A22',
          'green-light': '#8BD45A',
          deep: '#174A2E',
          'deep-2': '#0F3320',
          soft: '#F5F8F3',
          charcoal: '#202820',
          ink: '#131A13',
        },
      },
      fontFamily: {
        arabic: ['Cairo', 'Tajawal', 'Segoe UI', 'Tahoma', 'Arial', 'sans-serif'],
        latin: ['Inter', 'Segoe UI', 'Tahoma', 'Arial', 'sans-serif'],
        display: ['Tajawal', 'Cairo', 'Segoe UI', 'Tahoma', 'sans-serif'],
      },
      boxShadow: {
        premium: '0 20px 60px -15px rgba(23, 74, 46, 0.25)',
        card: '0 8px 30px -12px rgba(32, 40, 32, 0.18)',
        glow: '0 0 40px rgba(101, 184, 46, 0.35)',
      },
      backgroundImage: {
        'grid-fade':
          'radial-gradient(circle at 50% 0%, rgba(101,184,46,0.08), transparent 60%)',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-14px)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
      },
      animation: {
        float: 'float 6s ease-in-out infinite',
        shimmer: 'shimmer 2.5s linear infinite',
        marquee: 'marquee 30s linear infinite',
      },
    },
  },
  plugins: [],
};
export default config;
