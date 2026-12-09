import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

// Vite config: Vue SFC support, and proxy of /api to the dashboard server during development
export default defineConfig({
  plugins: [vue()],
  server: { proxy: { "/api": "http://127.0.0.1:4310" } },
});
