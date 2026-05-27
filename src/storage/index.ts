import { getPhotoTemplate } from "../editor/templates";
import type { CapturedPhoto, PhotoStyleId, ProcessedPhotoResult } from "../types";
import {
  cleanupOldImages,
  deleteImage,
  getImageObjectUrl,
  imageSourceToBlob,
  saveImageBlob,
} from "./imageStore";

const PHOTO_META_KEY = "fotos-de-ia:foto-capturada-meta";
const RESULT_META_KEY = "fotos-de-ia:resultado-meta";
const PHOTO_ID_KEY = "fotos-de-ia:fotoCapturadaId";
const RESULT_ID_KEY = "fotos-de-ia:resultadoId";

type CapturedPhotoMeta = {
  imageId: string;
  createdAt: number;
};

type ResultMeta = {
  originalImageId: string;
  processedImageId: string;
  styleId: PhotoStyleId;
  createdAt: string;
  segmentationUsed: boolean;
  aiGenerated?: boolean;
  warning?: string;
};

export async function saveCapturedPhoto(photo: CapturedPhoto): Promise<void> {
  try {
    const previousMeta = readJson<CapturedPhotoMeta>(PHOTO_META_KEY);
    const imageId = await saveImageSource(photo.dataUrl);

    sessionStorage.setItem(PHOTO_ID_KEY, imageId);
    sessionStorage.setItem(
      PHOTO_META_KEY,
      JSON.stringify({
        imageId,
        createdAt: photo.createdAt,
      } satisfies CapturedPhotoMeta),
    );

    if (previousMeta?.imageId && previousMeta.imageId !== imageId) {
      await deleteImage(previousMeta.imageId).catch(() => undefined);
    }
  } catch (error) {
    console.warn("Nao foi possivel salvar a foto capturada no IndexedDB.", error);
    throw new Error("Nao foi possivel salvar a foto no navegador. O Fotos de IA continua funcionando nesta tela.");
  }
}

export async function loadCapturedPhoto(): Promise<CapturedPhoto | undefined> {
  const meta = readJson<CapturedPhotoMeta>(PHOTO_META_KEY);
  if (!meta) return undefined;

  try {
    const dataUrl = await getImageObjectUrl(meta.imageId);
    if (!dataUrl) {
      sessionStorage.removeItem(PHOTO_META_KEY);
      sessionStorage.removeItem(PHOTO_ID_KEY);
      return undefined;
    }

    return {
      dataUrl,
      createdAt: meta.createdAt,
    };
  } catch (error) {
    console.warn("Nao foi possivel restaurar a foto capturada.", error);
    return undefined;
  }
}

export async function saveGeneratedResult(result: ProcessedPhotoResult): Promise<void> {
  try {
    const previousMeta = readJson<ResultMeta>(RESULT_META_KEY);
    const [originalImageId, processedImageId] = await Promise.all([
      saveImageSource(result.originalImageUrl),
      saveImageSource(result.processedImageUrl),
    ]);

    sessionStorage.setItem(RESULT_ID_KEY, processedImageId);
    sessionStorage.setItem(
      RESULT_META_KEY,
      JSON.stringify({
        originalImageId,
        processedImageId,
        styleId: result.styleId,
        createdAt: result.createdAt,
        segmentationUsed: result.segmentationUsed,
        aiGenerated: result.aiGenerated,
        warning: result.warning,
      } satisfies ResultMeta),
    );

    await deletePreviousResultImages(previousMeta, originalImageId, processedImageId);
  } catch (error) {
    console.warn("Nao foi possivel salvar o resultado no IndexedDB.", error);
    throw new Error("A imagem foi gerada, mas nao foi possivel salvar o resultado no navegador.");
  }
}

export async function loadGeneratedResult(): Promise<ProcessedPhotoResult | undefined> {
  const meta = readJson<ResultMeta>(RESULT_META_KEY);
  if (!meta) return undefined;

  try {
    const [originalImageUrl, processedImageUrl] = await Promise.all([
      getImageObjectUrl(meta.originalImageId),
      getImageObjectUrl(meta.processedImageId),
    ]);

    if (!originalImageUrl || !processedImageUrl) {
      sessionStorage.removeItem(RESULT_META_KEY);
      sessionStorage.removeItem(RESULT_ID_KEY);
      return undefined;
    }

    const style = getPhotoTemplate(meta.styleId);
    return {
      originalImageUrl,
      processedImageUrl,
      downloadUrl: processedImageUrl,
      styleId: meta.styleId,
      style,
      createdAt: meta.createdAt,
      segmentationUsed: meta.segmentationUsed,
      aiGenerated: meta.aiGenerated,
      warning: meta.warning,
    };
  } catch (error) {
    console.warn("Nao foi possivel restaurar o resultado salvo.", error);
    return undefined;
  }
}

export async function clearSessionStorage(): Promise<void> {
  const photoMeta = readJson<CapturedPhotoMeta>(PHOTO_META_KEY);
  const resultMeta = readJson<ResultMeta>(RESULT_META_KEY);

  sessionStorage.removeItem(PHOTO_META_KEY);
  sessionStorage.removeItem(RESULT_META_KEY);
  sessionStorage.removeItem(PHOTO_ID_KEY);
  sessionStorage.removeItem(RESULT_ID_KEY);

  await Promise.all([
    photoMeta?.imageId ? deleteImage(photoMeta.imageId).catch(() => undefined) : Promise.resolve(),
    resultMeta ? deletePreviousResultImages(resultMeta).catch(() => undefined) : Promise.resolve(),
    cleanupOldImages().catch(() => undefined),
  ]);
}

async function saveImageSource(source: string): Promise<string> {
  const blob = await imageSourceToBlob(source);
  return saveImageBlob(blob);
}

async function deletePreviousResultImages(
  meta?: ResultMeta,
  keepOriginalImageId?: string,
  keepProcessedImageId?: string,
): Promise<void> {
  if (!meta) return;

  const ids = [meta.originalImageId, meta.processedImageId].filter(
    (id) => id !== keepOriginalImageId && id !== keepProcessedImageId,
  );

  await Promise.all(ids.map((id) => deleteImage(id).catch(() => undefined)));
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
