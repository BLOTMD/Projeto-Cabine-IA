import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

export type ImageFileData = {
  buffer: Buffer;
  mimeType: "image/png" | "image/jpeg" | "image/webp";
  extension: "png" | "jpg" | "webp";
};

export type GeneratedImageRecord = {
  id: string;
  filename: string;
  relativePath: string;
  createdAt: string;
};

export function pngDataUrlToBuffer(dataUrl: string): Buffer {
  return dataUrlToImageFile(dataUrl).buffer;
}

export function dataUrlToImageFile(dataUrl: string): ImageFileData {
  const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([a-zA-Z0-9+/=]+)$/);
  if (!match) throw new Error("Envie uma imagem em data URL base64 valida.");

  const format = match[1].toLowerCase();
  const mimeType = format === "webp" ? "image/webp" : format === "png" ? "image/png" : "image/jpeg";
  const extension = format === "webp" ? "webp" : format === "png" ? "png" : "jpg";

  return {
    buffer: Buffer.from(match[2], "base64"),
    mimeType,
    extension,
  };
}

export async function savePngFile(directory: string, prefix: string, buffer: Buffer): Promise<string> {
  return saveImageFile(directory, prefix, { buffer, mimeType: "image/png", extension: "png" });
}

export async function saveGeneratedPngFile(uploadsRoot: string, buffer: Buffer): Promise<GeneratedImageRecord> {
  const generatedDir = getGeneratedUploadsDir(uploadsRoot);
  await fs.mkdir(generatedDir, { recursive: true });

  const createdAt = new Date();
  const filename = createGeneratedFilename(createdAt);
  await fs.writeFile(path.join(generatedDir, filename), buffer);

  return createGeneratedImageRecord(filename, createdAt);
}

export async function saveImageFile(directory: string, prefix: string, image: ImageFileData): Promise<string> {
  await fs.mkdir(directory, { recursive: true });
  const filename = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${image.extension}`;
  await fs.writeFile(path.join(directory, filename), image.buffer);
  return filename;
}

export async function listGeneratedImages(uploadsRoot: string, limit = 20): Promise<GeneratedImageRecord[]> {
  const generatedDir = getGeneratedUploadsDir(uploadsRoot);
  await fs.mkdir(generatedDir, { recursive: true });

  const entries = await fs.readdir(generatedDir, { withFileTypes: true });
  const records = await Promise.all(
    entries
      .filter((entry) => entry.isFile() && isGeneratedImageFilename(entry.name))
      .map(async (entry) => {
        const stats = await fs.stat(path.join(generatedDir, entry.name));
        return createGeneratedImageRecord(entry.name, stats.birthtimeMs > 0 ? stats.birthtime : stats.mtime);
      }),
  );

  return records
    .sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt))
    .slice(0, Math.max(0, limit));
}

export async function cleanupGeneratedImages(uploadsRoot: string, keepCount = 100): Promise<void> {
  const generatedDir = getGeneratedUploadsDir(uploadsRoot);
  const records = await listGeneratedImages(uploadsRoot, Number.MAX_SAFE_INTEGER);
  const recordsToDelete = records.slice(Math.max(0, keepCount));

  await Promise.all(
    recordsToDelete.map((record) => fs.unlink(path.join(generatedDir, record.filename)).catch(() => undefined)),
  );
}

export function getPublicFileUrl(filename: string, port: number): string {
  return getPublicUploadUrl(filename, port);
}

export function getPublicUploadUrl(relativePath: string, port: number): string {
  const cleanPath = relativePath
    .split(/[\\/]+/)
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  const publicBaseUrl = getPublicBaseUrl();
  if (publicBaseUrl) return `${publicBaseUrl}/uploads/${cleanPath}`;

  return `http://${getPublicHost()}:${port}/uploads/${cleanPath}`;
}

export function getPublicPhotoViewUrl(id: string, port: number): string {
  const publicBaseUrl = getPublicBaseUrl();
  const cleanId = encodeURIComponent(id);
  if (publicBaseUrl) return `${publicBaseUrl}/photo/${cleanId}`;

  return `http://${getPublicHost()}:${port}/photo/${cleanId}`;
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

  const candidates = Object.entries(os.networkInterfaces()).flatMap(([name, interfaces]) =>
    (interfaces ?? [])
      .filter((item) => item.family === "IPv4" && !item.internal && !isLocalhost(item.address))
      .map((item) => ({ name: name.toLowerCase(), address: item.address })),
  );
  const isHostOnlyOrLinkLocal = (address: string) =>
    address.startsWith("169.254.") || address.startsWith("192.168.56.");
  const preferred = candidates.find(({ name, address }) =>
    !isHostOnlyOrLinkLocal(address) && /wi-?fi|wireless|ethernet/i.test(name),
  );
  if (preferred) return preferred.address;

  const regular = candidates.find(({ address }) => !isHostOnlyOrLinkLocal(address));
  if (regular) return regular.address;

  return candidates[0]?.address ?? "127.0.0.1";
}

function isLocalhost(host: string): boolean {
  return host === "localhost" || host === "127.0.0.1" || host === "::1";
}

function getGeneratedUploadsDir(uploadsRoot: string): string {
  return path.join(uploadsRoot, "generated");
}

function createGeneratedFilename(createdAt: Date): string {
  const timestamp = createdAt
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "")
    .replace("T", "-");
  const suffix = Math.random().toString(36).slice(2, 8);
  return `generated-${timestamp}-${suffix}.png`;
}

function createGeneratedImageRecord(filename: string, createdAt: Date): GeneratedImageRecord {
  return {
    id: filename.replace(/\.png$/i, ""),
    filename,
    relativePath: `generated/${filename}`,
    createdAt: createdAt.toISOString(),
  };
}

function isGeneratedImageFilename(filename: string): boolean {
  return /^generated-\d{8}-\d{6}-[a-z0-9]{6}\.png$/i.test(filename);
}
