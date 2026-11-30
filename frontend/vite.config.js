import { resolve } from "node:path";
import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  esbuild: { jsx: "automatic" },
  build: {
    rollupOptions: {
      input: {
        main: resolve(root, "index.html"),
        juego: resolve(root, "juego.html"),
        ranking: resolve(root, "ranking.html"),
      },
    },
  },
});
