import { applyFakeNeonGlow, applyVignette, buildCanvasFilter } from "./filters";
import { drawImageFit } from "../canvas/drawImageFit";
import type { CapturedPhoto, LocalProcessingOptions, PhotoTemplate, SegmenterResult } from "../types";

type DrawRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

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
  if (template.filter.glow) applyFakeNeonGlow(context, canvas.width, canvas.height, template.background.accent);
  drawFrame(context, canvas, template);
  await drawLogo(context, canvas);
  drawTemplateText(context, canvas, template, options.includeDateTime ?? true);

  return canvas.toDataURL("image/png");
}

function drawBackground(context: CanvasRenderingContext2D, canvas: HTMLCanvasElement, template: PhotoTemplate): void {
  const gradient = context.createLinearGradient(0, 0, canvas.width, canvas.height);
  template.background.colors.forEach((color, index) => {
    gradient.addColorStop(index / Math.max(template.background.colors.length - 1, 1), color);
  });

  context.fillStyle = gradient;
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.save();
  context.globalAlpha = 0.28;
  context.strokeStyle = template.background.accent;
  context.lineWidth = 2;
  for (let x = -canvas.height; x < canvas.width; x += 74) {
    context.beginPath();
    context.moveTo(x, canvas.height);
    context.lineTo(x + canvas.height, 0);
    context.stroke();
  }
  context.restore();
}

function drawSubject(
  context: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  segment: SegmenterResult,
  template: PhotoTemplate,
): void {
  const rect = getContainRect(image.width, image.height, canvas.width, canvas.height);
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

  if (segment.mask) {
    const alphaCanvas = createScaledSoftMask(segment.mask, canvas.width, canvas.height, rect);

    subjectContext.globalCompositeOperation = "destination-in";
    subjectContext.drawImage(alphaCanvas, 0, 0);
    subjectContext.globalCompositeOperation = "source-over";
  } else {
    subjectContext.globalAlpha = 0.34;
    subjectContext.fillStyle = template.background.colors[0] ?? "#070911";
    subjectContext.fillRect(0, 0, canvas.width, canvas.height);
    subjectContext.globalAlpha = 1;
  }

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

function createScaledSoftMask(mask: ImageData, width: number, height: number, rect: DrawRect): HTMLCanvasElement {
  const maskCanvas = document.createElement("canvas");
  maskCanvas.width = mask.width;
  maskCanvas.height = mask.height;
  getCanvasContext(maskCanvas).putImageData(mask, 0, 0);

  const scaledMask = document.createElement("canvas");
  scaledMask.width = width;
  scaledMask.height = height;
  const scaledContext = getCanvasContext(scaledMask);
  scaledContext.imageSmoothingEnabled = true;
  scaledContext.imageSmoothingQuality = "high";
  scaledContext.drawImage(maskCanvas, rect.x, rect.y, rect.width, rect.height);

  const softMask = document.createElement("canvas");
  softMask.width = width;
  softMask.height = height;
  const softContext = getCanvasContext(softMask);
  softContext.filter = "blur(3px)";
  softContext.drawImage(scaledMask, 0, 0);

  return softMask;
}

function shouldShowSegmentationDebug(): boolean {
  const params = new URLSearchParams(window.location.search);
  return params.get("debugMask") === "1" || localStorage.getItem("cabine-ia:debug-mask") === "1";
}

function drawFrame(context: CanvasRenderingContext2D, canvas: HTMLCanvasElement, template: PhotoTemplate): void {
  const { inset, radius, width, color } = template.frame;
  const rectWidth = canvas.width - inset * 2;
  const rectHeight = canvas.height - inset * 2;

  context.save();
  context.strokeStyle = color;
  context.lineWidth = width;
  context.shadowColor = template.background.accent;
  context.shadowBlur = template.filter.glow ? 28 : 10;
  roundedRect(context, inset, inset, rectWidth, rectHeight, radius);
  context.stroke();
  context.restore();
}

async function drawLogo(context: CanvasRenderingContext2D, canvas: HTMLCanvasElement): Promise<void> {
  try {
    const logo = await loadImage(`${import.meta.env.BASE_URL}images/ska-tech-hub-logo.png`);
    const maxWidth = 230;
    const ratio = logo.height / logo.width;
    const width = Math.min(maxWidth, canvas.width * 0.24);
    const height = width * ratio;
    context.drawImage(logo, canvas.width - width - 78, 78, width, height);
  } catch {
    context.save();
    context.fillStyle = "rgba(247, 251, 255, 0.9)";
    context.font = "800 32px Inter, Arial, sans-serif";
    context.textAlign = "right";
    context.shadowColor = "rgba(56, 232, 255, 0.55)";
    context.shadowBlur = 16;
    context.fillText("SKA Tech Hub", canvas.width - 78, 112);
    context.restore();
  }
}

function drawTemplateText(
  context: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  template: PhotoTemplate,
  includeDateTime: boolean,
): void {
  context.save();
  context.textAlign = "left";
  context.fillStyle = template.text.color;
  context.shadowColor = template.text.shadowColor;
  context.shadowBlur = 22;
  context.font = "900 72px Inter, Arial, sans-serif";
  context.fillText(template.text.label, 78, canvas.height - 152);

  if (includeDateTime) {
    context.shadowBlur = 8;
    context.font = "700 28px Inter, Arial, sans-serif";
    context.fillText(new Date().toLocaleString("pt-BR"), 82, canvas.height - 104);
  }
  context.restore();
}

function getContainRect(sourceWidth: number, sourceHeight: number, targetWidth: number, targetHeight: number): DrawRect {
  const scale = Math.min(targetWidth / sourceWidth, targetHeight / sourceHeight);
  const width = sourceWidth * scale;
  const height = sourceHeight * scale;

  return {
    x: (targetWidth - width) / 2,
    y: (targetHeight - height) / 2,
    width,
    height,
  };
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

function roundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.lineTo(x + width - radius, y);
  context.quadraticCurveTo(x + width, y, x + width, y + radius);
  context.lineTo(x + width, y + height - radius);
  context.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  context.lineTo(x + radius, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - radius);
  context.lineTo(x, y + radius);
  context.quadraticCurveTo(x, y, x + radius, y);
  context.closePath();
}
