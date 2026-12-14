import { defineConfig, loadEnv } from "vite";
import { basename } from "node:path";
import { renderPageLayout } from "./src/shared/page-layout.js";
import { readSession, SESSION } from "./src/auth/session-storage.js";
import { renderSessionNavbar } from "./src/shared/navbar.js";
import { markServiceCheck, SERVICE_READY } from "./src/shared/start-page.js";
import react from "@vitejs/plugin-react";

const pages = {
  "index.html": "/src/shared/ui.js",
  "publicaciones.html": "/src/main.jsx",
  "detalle.html": "/src/main.jsx",
  "similares.html": "/src/publications/similar.jsx",
  "cartel.html": "/src/publications/poster.jsx",
  "login.html": "/src/auth/forms.js",
  "registro.html": "/src/auth/forms.js",
  "confirmar.html": "/src/auth/confirm.js",
  "perfil.html": "/src/profile/main.js",
  "notificaciones.html": "/src/notifications/main.jsx",
  "mensajes.html": "/src/chat/main.jsx",
  "publicar.html": "/src/publications/create/form.js",
  "administracion.html": "/src/admin/main.jsx",
  "zonas.html": "/src/admin/main.jsx",
};

function backendProxy(mode) {
  const backend = process.env.BACKEND_URL || loadEnv(mode, process.cwd(), "BACKEND_").BACKEND_URL || "http://127.0.0.1:8080";
  return { "/api": backend, "/health": backend };
}

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    {
      name: "page-startup",
      transformIndexHtml: {
        order: "pre",
        handler(_, { filename }) {
          const entry = pages[basename(filename)];
          if (!entry) return [];
          return [{
            tag: "script",
            children: `(${markServiceCheck.toString()})(${JSON.stringify(SERVICE_READY)})`,
            injectTo: "head-prepend",
          }, {
            tag: "script",
            attrs: { type: "module" },
            children: `import { startPage } from "/src/shared/start-page.js";
              startPage(() => import(${JSON.stringify(entry)}));`,
            injectTo: "body",
          }];
        },
      },
    },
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
        return html.includes("data-sesion") ? html.replace("</header>", () => script + "</header>") : html;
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
    proxy: backendProxy(mode),
  },
  build: {
    rollupOptions: {
      input: Object.keys(pages),
    },
  },
}));

