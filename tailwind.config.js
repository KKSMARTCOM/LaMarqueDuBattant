/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{html,js,jsx,ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        montserrat: ["Montserrat", "sans-serif"],
        commuter: ["Commuter Sans", "sans-serif"],
      },
      colors: {
        admin: {
          // Sidebar
          sidebar: "#0F1117",
          "sidebar-hover": "#1A1D27",
          "sidebar-active": "#1E2130",
          "sidebar-border": "#252836",
          // Accent principal
          accent: "#6366F1",
          "accent-light": "#818CF8",
          "accent-dark": "#4F46E5",
          "accent-muted": "#EEF2FF",
          // Surfaces
          bg: "#F8F9FC",
          surface: "#FFFFFF",
          "surface-2": "#F1F4F9",
          border: "#E5E9F2",
          "border-dark": "#D0D7E6",
          // Textes
          text: "#1A1D27",
          "text-secondary": "#6B7594",
          "text-muted": "#A0A9C4",
          // États
          success: "#10B981",
          "success-light": "#ECFDF5",
          warning: "#F59E0B",
          "warning-light": "#FFFBEB",
          danger: "#EF4444",
          "danger-light": "#FEF2F2",
          info: "#3B82F6",
          "info-light": "#EFF6FF",
        },
      },
      boxShadow: {
        "admin-card": "0 1px 3px 0 rgba(0,0,0,.06), 0 1px 2px -1px rgba(0,0,0,.06)",
        "admin-card-hover": "0 4px 12px 0 rgba(0,0,0,.10)",
        "admin-modal": "0 20px 60px -10px rgba(0,0,0,.25)",
        "admin-sidebar": "4px 0 20px rgba(0,0,0,.15)",
      },
      borderRadius: {
        "admin": "10px",
        "admin-lg": "14px",
        "admin-xl": "18px",
      },
    },
  },
  plugins: [],
}
