import { buildApiUrl, createApiConnectionError } from "../config/api";
import type { PhotoHistoryItem } from "../types";

export const DEFAULT_PHOTO_HISTORY_LIMIT = 30;

export async function loadPhotoHistory(limit = DEFAULT_PHOTO_HISTORY_LIMIT): Promise<PhotoHistoryItem[]> {
  const endpoint = buildApiUrl(`/api/photos/history?limit=${encodeURIComponent(String(limit))}`);
  let response: Response;

  try {
    response = await fetch(endpoint, {
      method: "GET",
      headers: { Accept: "application/json" },
    });
  } catch (error) {
    throw createApiConnectionError("carregar historico de fotos", endpoint, error);
  }

  const data = (await response.json().catch(() => undefined)) as unknown;
  if (!response.ok || !Array.isArray(data)) {
    throw new Error("Nao foi possivel carregar o historico de fotos.");
  }

  return data.filter(isPhotoHistoryItem);
}

function isPhotoHistoryItem(value: unknown): value is PhotoHistoryItem {
  if (!value || typeof value !== "object") return false;

  const item = value as Partial<PhotoHistoryItem>;
  return Boolean(
    item.id &&
      item.url &&
      item.createdAt &&
      typeof item.id === "string" &&
      typeof item.url === "string" &&
      typeof item.createdAt === "string",
  );
}
