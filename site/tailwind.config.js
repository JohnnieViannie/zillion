/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
theme: {
  extend: {
    colors: {
      primary: {
        100: "#0c77bb",   // Cerulean Blue (Light)
        200: "#0c77bb",   // Azure Blue (Primary)
        300: "#0c77bb"    // Mint Green (Dark)
      },
      black: {
        100: "#212625",   // Eerie Black (Darkest)
        200: "#424C4A",   // Charcoal (Darker)
        300: "#57605E",   // Davy's Grey (Dark)
        400: "#82918E",   // Cadet Grey (Light)
        500: "#212326"    // Outer Space (Lightest)
      },
      secondary: {
        200: "#FFBC9F"  ,  // Peach (Secondary)
        300: "#158779",
      },
      tertiary: {
        200: "#FFF",      // White (Light)
        300: "#fff"       // White (Lightest)
      }
    },
    fontFamily: {
      "head": ["Plus Jakarta Sans", "sans-serif"],  // Head font family
      "body": ["DM Sans", "sans-serif"]            // Body font family
    },
    opacity: {
      "15": ".15"       // Opacity level
    }
  },
},
  plugins: [],
}
