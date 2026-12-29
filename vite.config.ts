import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const publicKeys = ["VITE_SUPABASE_URL", "VITE_SUPABASE_ANON_KEY", "VITE_SECTION_PRELOAD"];
  const api = { target: "http://127.0.0.1:" + (process.env.PORT || 3001), changeOrigin: true };
  const proxy = { "/api": api, "/sitemap.xml": api };
  return {
    envPrefix: [],
    define: Object.fromEntries(publicKeys.map(key => [`import.meta.env.${key}`, JSON.stringify(env[key]) ?? 'undefined'])),
    preview: { proxy },
    plugins: [react(), tailwindcss()],
    optimizeDeps: {
      include: ["driver.js"],
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            "react-vendor": ["react", "react-dom", "react-dom/client", "react-router-dom"],
            "motion-vendor": ["motion", "lenis"],
            "supabase-vendor": ["@supabase/supabase-js"],
          },
        },
      },
    },
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "."),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== "true",
      proxy,
    },
  };
});
