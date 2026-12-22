// Configuracion base de una app del kit webmaster.
// El unico cambio por app es el puerto y la URL del sitio.
import { fileURLToPath } from "node:url";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";
import { appConfig } from "../../scripts/site-config.mjs";

export default defineConfig({
  ...appConfig("arquitectura"),
  devToolbar: { enabled: false },
  server: { port: 3026, host: true },
  preview: { port: 3026, host: true },
  integrations: [react()],
  vite: {
    // Keep the production JSX runtime used by diagnostics out of a live dev server.
    cacheDir: `node_modules/.vite-${process.env.NODE_ENV === "production" ? "production" : "development"}`,
    // Tailwind v4 como plugin de Vite (no PostCSS).
    plugins: [tailwindcss()],
    resolve: {
      alias: {
        "@lib": fileURLToPath(new URL("./src/lib", import.meta.url)),
      },
    },
  },
});
