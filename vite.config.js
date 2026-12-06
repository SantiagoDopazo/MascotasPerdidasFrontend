import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    {
      name: "page-transitions",
      // Chrome checks the destination's opt-in before its first render.
      transformIndexHtml() {
        return [{
          tag: "style",
          children: "@media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto; } }",
          injectTo: "head-prepend",
        }];
      },
    },
  ],
  server: {
    proxy: { "/api": process.env.BACKEND_URL || loadEnv(mode, process.cwd(), "BACKEND_").BACKEND_URL || "http://127.0.0.1:8080" },
  },
  build: {
    rollupOptions: {
      input: ["index.html", "publicaciones.html", "detalle.html", "login.html", "registro.html", "perfil.html", "notificaciones.html", "publicar.html", "administracion.html", "zonas.html"],
    },
  },
}));

