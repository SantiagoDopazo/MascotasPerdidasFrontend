import { defineConfig, loadEnv } from "vite";
import { basename } from "node:path";
import { renderPageLayout } from "./src/shared/page-layout.js";
import { readSession, SESSION } from "./src/auth/session-storage.js";
import { renderSessionNavbar } from "./src/shared/navbar.js";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    {
      name: "navbar-fonts",
      transformIndexHtml: {
        order: "pre",
        handler() {
          return [600, 700].map(weight => ({
            tag: "link",
            attrs: {
              rel: "preload", as: "font", type: "font/woff2", crossorigin: "",
              href: `/node_modules/@fontsource/poppins/files/poppins-latin-${weight}-normal.woff2`,
            },
            injectTo: "head-prepend",
          }));
        },
      },
    },
    {
      name: "page-layout",
      transformIndexHtml(source, { filename }) {
        const html = renderPageLayout(source, basename(filename));
        // Populate the header while parsing, before its initial layout.
        const script = `<script>(function () {
          const auth = (${readSession.toString()})(${JSON.stringify(SESSION)});
          (${renderSessionNavbar.toString()})(auth?.user);
        })()</script>`;
        return {
          html: html.includes("data-sesion") ? html.replace("</header>", () => script + "</header>") : html,
          tags: [{
            tag: "script",
            children: 'document.documentElement.classList.add("checking-service")',
            injectTo: "head-prepend",
          }],
        };
      },
    },
    {
      name: "page-transitions",
      // Con HTML en streaming, esperar a que el menú de sesión esté completo.
      transformIndexHtml() {
        return [{
          tag: "link",
          attrs: { rel: "expect", href: "#site-header-ready", blocking: "render" },
          injectTo: "head-prepend",
        }, {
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
      input: ["index.html", "publicaciones.html", "detalle.html", "login.html", "registro.html", "confirmar.html", "perfil.html", "notificaciones.html", "mensajes.html", "publicar.html", "administracion.html", "zonas.html"],
    },
  },
}));

