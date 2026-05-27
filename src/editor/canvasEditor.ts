import { applyVignette, buildCanvasFilter } from "./filters";
import { drawImageFit } from "../canvas/drawImageFit";
import type { CapturedPhoto, LocalProcessingOptions, PhotoTemplate, SegmenterResult } from "../types";

export async function renderPhotoTemplate(
  photo: CapturedPhoto,
  template: PhotoTemplate,
  segment: SegmenterResult,
  options: LocalProcessingOptions = {},
): Promise<string> {
  const canvas = document.createElement("canvas");
  const image = await loadImage(photo.dataUrl);
  const size = getOutputSize(options.outputSize, image);
  canvas.width = size.width;
  canvas.height = size.height;

  const context = getCanvasContext(canvas);

  drawBackground(context, canvas, template);
  drawSubject(context, canvas, image, segment, template);
  applyVignette(context, canvas.width, canvas.height, template.filter.vignette);

  return canvas.toDataURL("image/png");
}

function drawBackground(context: CanvasRenderingContext2D, canvas: HTMLCanvasElement, template: PhotoTemplate): void {
  const gradient = context.createLinearGradient(0, 0, canvas.width, canvas.height);
  template.background.colors.forEach((color, index) => {
    gradient.addColorStop(index / Math.max(template.background.colors.length - 1, 1), color);
  });

  context.fillStyle = gradient;
  context.fillRect(0, 0, canvas.width, canvas.height);
}

function drawSubject(
  context: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  segment: SegmenterResult,
  template: PhotoTemplate,
): void {
  const subjectCanvas = document.createElement("canvas");
  subjectCanvas.width = canvas.width;
  subjectCanvas.height = canvas.height;
  const subjectContext = getCanvasContext(subjectCanvas);

  subjectContext.save();
  subjectContext.filter = buildCanvasFilter(template);
  drawImageFit(
    subjectContext,
    image,
    { width: image.width, height: image.height },
    { width: canvas.width, height: canvas.height },
    "contain",
  );
  subjectContext.restore();

  context.drawImage(subjectCanvas, 0, 0);

  if (segment.mask && shouldShowSegmentationDebug()) {
    drawDebugMask(context, segment.mask);
  }
}

function drawDebugMask(context: CanvasRenderingContext2D, mask: ImageData): void {
  const debugCanvas = document.createElement("canvas");
  debugCanvas.width = mask.width;
  debugCanvas.height = mask.height;
  getCanvasContext(debugCanvas).putImageData(mask, 0, 0);

  context.save();
  context.globalAlpha = 0.82;
  context.drawImage(debugCanvas, 42, 42, 220, 220);
  context.restore();
}

function shouldShowSegmentationDebug(): boolean {
  const params = new URLSearchParams(window.location.search);
  return params.get("debugMask") === "1" || localStorage.getItem("fotos-de-ia:debug-mask") === "1";
}

function getOutputSize(
  outputSize: LocalProcessingOptions["outputSize"],
  source: HTMLImageElement,
): { width: number; height: number } {
  if (outputSize === "source") {
    const longestSide = Math.max(source.width, source.height);
    const scale = Math.min(1, 1600 / longestSide);
    return {
      width: Math.round(source.width * scale),
      height: Math.round(source.height * scale),
    };
  }

  return outputSize === "square" ? { width: 1080, height: 1080 } : { width: 1080, height: 1350 };
}

function getCanvasContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas nao esta disponivel neste navegador.");
  return context;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Nao foi possivel carregar a imagem: ${src}`));
    image.src = src;
  });
}
