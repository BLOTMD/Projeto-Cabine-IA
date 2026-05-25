import { renderPhotoTemplate } from "../editor/canvasEditor";
import { getPhotoTemplate } from "../editor/templates";
import { segmentPerson } from "../segmentation/personSegmenter";
import type { CapturedPhoto, LocalProcessingOptions, PhotoTemplate, ProcessedPhotoResult } from "../types";

export async function processPhotoLocally(
  photo: CapturedPhoto,
  template: PhotoTemplate,
  options: LocalProcessingOptions = {},
): Promise<ProcessedPhotoResult> {
  const sourceImage = await loadImage(photo.dataUrl);
  const segmentation = await segmentPerson(sourceImage);
  const processedImageUrl = await renderPhotoTemplate(photo, template, segmentation, options);

  return {
    originalImageUrl: photo.dataUrl,
    processedImageUrl,
    downloadUrl: createDownloadUrl(processedImageUrl),
    styleId: template.id,
    style: getPhotoTemplate(template.id),
    createdAt: new Date().toISOString(),
    segmentationUsed: segmentation.didSegment,
    warning: segmentation.error,
  };
}

function createDownloadUrl(dataUrl: string): string {
  try {
    const byteString = window.atob(dataUrl.split(",")[1] ?? "");
    const mime = dataUrl.match(/^data:([^;]+);/)?.[1] ?? "image/png";
    const bytes = new Uint8Array(byteString.length);
    for (let index = 0; index < byteString.length; index += 1) {
      bytes[index] = byteString.charCodeAt(index);
    }

    return URL.createObjectURL(new Blob([bytes], { type: mime }));
  } catch {
    return dataUrl;
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Nao foi possivel preparar a foto capturada para processamento."));
    image.src = src;
  });
}
