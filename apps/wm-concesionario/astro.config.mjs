import { fileURLToPath } from "node:url";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";
import { appConfig } from "../../scripts/site-config.mjs";

export default defineConfig({
  ...appConfig("concesionario"),
  devToolbar: { enabled: false },
  server: { port: 3021, host: true },
  preview: { port: 3021, host: true },
  integrations: [react()],
  vite: {
    // A concurrent check/build must not replace the live server's JSX development runtime.
    cacheDir: process.env.NODE_ENV === "development" ? "node_modules/.vite-dev" : "node_modules/.vite",
    // Tailwind v4 como plugin de Vite (no PostCSS).
    plugins: [tailwindcss()],
    resolve: {
      alias: {
        "@lib": fileURLToPath(new URL("./src/lib", import.meta.url)),
      },
    },
  },
});
