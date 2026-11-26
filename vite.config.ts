import { defineConfig } from "vite";

const basePath = normalizeBasePath(process.env.VITE_BASE_PATH ?? "/");
const backendPort = Number(process.env.PORT ?? process.env.PHOTO_SERVER_PORT ?? 3000);

export default defineConfig({
  base: basePath,
  server: {
    proxy: {
      "/api": `http://127.0.0.1:${backendPort}`,
      "/uploads": `http://127.0.0.1:${backendPort}`,
      "/photo": `http://127.0.0.1:${backendPort}`,
      "/download": `http://127.0.0.1:${backendPort}`,
    },
  },
});

function normalizeBasePath(value: string): string {
  const trimmed = value.trim();
  if (!trimmed || trimmed === "/") return "/";

  return `/${trimmed.replace(/^\/+|\/+$/g, "")}/`;
}
