/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        parchment: {
          50: '#FFFDF7',
          100: '#F9EFD8',
          200: '#F5E6C8',
          300: '#EAD3A8',
          400: '#DCC08A',
          500: '#C8A568',
        },
        brass: {
          300: '#F9DC7E',
          400: '#E5B84B',
          500: '#D9A441',
          600: '#B07D23',
        },
        ocean: {
          950: '#050d17',
          900: '#071320',
          800: '#0c1f35',
          700: '#132f4f',
          600: '#1d4570',
        },
        wood: {
          950: '#1A0E07',
          900: '#2E180B',
          800: '#4A2812',
          700: '#6B3E1E',
          600: '#88512A',
        },
        gold: {
          300: '#fde68a',
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
        },
      },
      keyframes: {
        breathe: {
          '0%, 100%': { transform: 'translateY(0px) scale(1)' },
          '50%': { transform: 'translateY(-3.5px) scale(1.022)' },
        },
        runBob: {
          '0%, 100%': { transform: 'translateY(0px) rotate(-2deg)' },
          '50%': { transform: 'translateY(-6px) rotate(3deg)' },
        },
        shipBob: {
          '0%, 100%': { transform: 'translateY(0px) rotate(-0.8deg)' },
          '50%': { transform: 'translateY(-4px) rotate(1deg)' },
        },
        cloudDrift: {
          '0%': { transform: 'translateX(-18px)' },
          '50%': { transform: 'translateX(18px)' },
          '100%': { transform: 'translateX(-18px)' },
        },
        floatUp: {
          '0%': { opacity: '1', transform: 'translateY(0px) scale(0.9)' },
          '25%': { opacity: '1', transform: 'translateY(-14px) scale(1.15)' },
          '100%': { opacity: '0', transform: 'translateY(-42px) scale(0.95)' },
        },
        screenShake: {
          '0%, 100%': { transform: 'translate(0, 0)' },
          '20%': { transform: 'translate(-5px, 3px)' },
          '40%': { transform: 'translate(5px, -4px)' },
          '60%': { transform: 'translate(-4px, -2px)' },
          '80%': { transform: 'translate(4px, 3px)' },
        },
        hitFlash: {
          '0%, 100%': { filter: 'brightness(1)' },
          '35%': { filter: 'brightness(2.4) saturate(1.6)' },
        },
        chestShake: {
          '0%, 100%': { transform: 'rotate(0deg) scale(1)' },
          '20%': { transform: 'rotate(-7deg) scale(1.06)' },
          '40%': { transform: 'rotate(7deg) scale(1.08)' },
          '60%': { transform: 'rotate(-5deg) scale(1.1)' },
          '80%': { transform: 'rotate(5deg) scale(1.06)' },
        },
        cutInSlide: {
          '0%': { opacity: '0', transform: 'translateX(-40px) scale(0.92)' },
          '18%': { opacity: '1', transform: 'translateX(0px) scale(1.02)' },
          '82%': { opacity: '1', transform: 'translateX(0px) scale(1)' },
          '100%': { opacity: '0', transform: 'translateX(35px) scale(0.96)' },
        },
      },
      animation: {
        breathe: 'breathe 2.4s ease-in-out infinite',
        'run-bob': 'runBob 0.42s ease-in-out infinite',
        'ship-bob': 'shipBob 3.8s ease-in-out infinite',
        'cloud-drift': 'cloudDrift 14s ease-in-out infinite',
        'float-up': 'floatUp 0.9s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'screen-shake': 'screenShake 0.32s ease-in-out',
        'hit-flash': 'hitFlash 0.28s ease-out',
        'chest-shake': 'chestShake 0.55s ease-in-out infinite',
        'cut-in': 'cutInSlide 1.05s cubic-bezier(0.22, 1, 0.36, 1) forwards',
      },
    },
  },
  plugins: [],
};
