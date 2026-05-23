import type { CapturedPhoto, GeneratedImageResult } from "./types";

const PHOTO_KEY = "cabine-ia:foto-capturada";
const RESULT_KEY = "cabine-ia:resultado";

export function saveCapturedPhoto(photo: CapturedPhoto): void {
  sessionStorage.setItem(PHOTO_KEY, JSON.stringify(photo));
}

export function loadCapturedPhoto(): CapturedPhoto | undefined {
  return readJson<CapturedPhoto>(PHOTO_KEY);
}

export function saveGeneratedResult(result: GeneratedImageResult): void {
  sessionStorage.setItem(RESULT_KEY, JSON.stringify(result));
}

export function clearSessionStorage(): void {
  sessionStorage.removeItem(PHOTO_KEY);
  sessionStorage.removeItem(RESULT_KEY);
}

function readJson<T>(key: string): T | undefined {
  const raw = sessionStorage.getItem(key);
  if (!raw) return undefined;

  try {
    return JSON.parse(raw) as T;
  } catch {
    sessionStorage.removeItem(key);
    return undefined;
  }
}
