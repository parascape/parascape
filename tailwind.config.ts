
import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],

  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],

  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },

    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",

        parascape: {
          green: "#10B981",
          "green-bright": "#3ECF8E",
          "green-dark": "#2D5A27",
          "green-light": "#4ADE80",
          "green-glow": "#3ECF8E20",
        },

        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },

        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },

        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },

        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },

        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },

        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },

        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },

      keyframes: {
        "fade-up": {
          "0%": {
            opacity: "0",
            transform: "translateY(10px)",
          },
          "100%": {
            opacity: "1",
            transform: "translateY(0)",
          },
        },

        "caret-blink": {
          "0%, 100%": {
            opacity: "0",
          },
          "50%": {
            opacity: "1",
          },
        },

        "boot-up": {
          "0%": {
            opacity: "0",
            transform: "scale(0.8) translateY(20px)",
          },
          "50%": {
            opacity: "0.7",
            transform: "scale(1.05) translateY(-5px)",
          },
          "100%": {
            opacity: "1",
            transform: "scale(1) translateY(0)",
          },
        },

        "green-pulse": {
          "0%, 100%": {
            boxShadow: "0 0 20px rgba(62, 207, 142, 0.3)",
          },
          "50%": {
            boxShadow: "0 0 40px rgba(62, 207, 142, 0.6)",
          },
        },
      },

      animation: {
        "fade-up": "fade-up 0.5s ease-out",
        "caret-blink": "caret-blink 1s linear infinite",
        "boot-up": "boot-up 0.8s ease-out",
        "green-pulse": "green-pulse 2s ease-in-out infinite",
      },
    },
  },

  plugins: [],
} satisfies Config;
