import { IMAGE_QUALITY_SETTINGS, QUALITY_MODE } from "../config/qualityMode";

export async function prepareImageForApi(dataUrl: string): Promise<string> {
  const settings = IMAGE_QUALITY_SETTINGS[QUALITY_MODE];
  const image = await loadImage(dataUrl);
  const scale = Math.min(1, settings.maxWidth / image.naturalWidth);
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas nao esta disponivel para preparar a imagem.");

  context.drawImage(image, 0, 0, width, height);
  return canvas.toDataURL(settings.mimeType, settings.quality);
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Nao foi possivel otimizar a foto antes do envio."));
    image.src = src;
  });
}
