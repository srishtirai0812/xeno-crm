/** @type {import('tailwindcss').Config} */
module.exports = {

  darkMode: 'class',

  content: [

    "./src/**/*.{js,jsx,ts,tsx}"

  ],

  theme: {

    extend: {

      colors: {

        xeno: {

          50:'#f0f4ff',

          100:'#e0e9ff',

          200:'#c7d6ff',

          300:'#a4b8ff',

          400:'#7b91ff',

          500:'#5163f5',

          600:'#3d47e8',

          700:'#3135cc',

          800:'#2a2da5',

          900:'#272c82',

          950:'#191b4f',

        }

      },

      fontFamily: {

        sans:[

          'Inter',

          'system-ui',

          'sans-serif'

        ],

        mono:[

          'JetBrains Mono',

          'monospace'

        ],

      },

    },

  },

  plugins: [],

};