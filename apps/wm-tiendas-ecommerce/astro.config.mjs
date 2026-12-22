import { cp } from "node:fs/promises";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "astro/config";
import { appConfig } from "../../scripts/site-config.mjs";

export default defineConfig({
  ...appConfig("tiendas-ecommerce"),
  server: { port: 3029, host: true },
  preview: { port: 3029, host: true },
  // The pinned kit fallback would shadow the store's own 404 page in static builds.
  integrations: [{
    name: "trama-public",
    hooks: {
      "astro:config:setup": async ({ command, config, createCodegenDir, updateConfig }) => {
        if (command !== "build") return;
        const publicDir = createCodegenDir();
        await cp(config.publicDir, publicDir, {
          recursive: true,
          filter: (file) => basename(file) !== "404.html",
        });
        updateConfig({ publicDir });
      },
    },
  }],
  vite: {
    resolve: {
      alias: {
        "@lib": fileURLToPath(new URL("./src/lib", import.meta.url)),
      },
    },
  },
});
