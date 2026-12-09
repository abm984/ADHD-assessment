/// <reference types="vitest" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base "./" makes the build work on any GitHub Pages path (user.github.io/<repo>/)
export default defineConfig({
  base: "./",
  plugins: [react()],
  build: { rollupOptions: { output: { manualChunks: { charts: ["recharts"], motion: ["framer-motion"], react: ["react", "react-dom", "react-router-dom"] } } } },
  test: { environment: "node", include: ["src/**/*.test.ts"] },
});
