import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

export function pngDataUrlToBuffer(dataUrl: string): Buffer {
  const match = dataUrl.match(/^data:image\/(?:png|jpeg|jpg|webp);base64,([a-zA-Z0-9+/=]+)$/);
  if (!match) {
    throw new Error("Envie uma imagem em data URL base64 valida.");
  }

  return Buffer.from(match[1], "base64");
}

export async function savePngFile(directory: string, prefix: string, buffer: Buffer): Promise<string> {
  await fs.mkdir(directory, { recursive: true });
  const filename = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.png`;
  await fs.writeFile(path.join(directory, filename), buffer);
  return filename;
}

export function getPublicFileUrl(filename: string, port: number): string {
  const publicBaseUrl = getPublicBaseUrl();
  if (publicBaseUrl) return `${publicBaseUrl}/uploads/${filename}`;

  return `http://${getPublicHost()}:${port}/uploads/${filename}`;
}

export function getPublicDownloadPageUrl(filename: string, port: number): string {
  const publicBaseUrl = getPublicBaseUrl();
  if (publicBaseUrl) return `${publicBaseUrl}/download/${filename}`;

  return `http://${getPublicHost()}:${port}/download/${filename}`;
}

export function getPublicBaseUrl(): string | undefined {
  const configuredBaseUrl = process.env.PUBLIC_BASE_URL?.trim();
  if (!configuredBaseUrl) return undefined;

  try {
    const url = new URL(configuredBaseUrl);
    return url.toString().replace(/\/$/, "");
  } catch {
    console.warn("PUBLIC_BASE_URL invalida. Usando PUBLIC_HOST e PORT como fallback.");
    return undefined;
  }
}

export function getPublicHost(): string {
  const configuredHost = process.env.PUBLIC_HOST?.trim();
  if (configuredHost && !isLocalhost(configuredHost)) return configuredHost;

  for (const interfaces of Object.values(os.networkInterfaces())) {
    for (const item of interfaces ?? []) {
      if (item.family === "IPv4" && !item.internal && !isLocalhost(item.address)) {
        return item.address;
      }
    }
  }

  return "127.0.0.1";
}

function isLocalhost(host: string): boolean {
  return host === "localhost" || host === "127.0.0.1" || host === "::1";
}
