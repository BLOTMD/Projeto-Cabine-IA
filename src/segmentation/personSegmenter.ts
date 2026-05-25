import type { SegmenterResult } from "../types";

type SegmenterModule = typeof import("@mediapipe/tasks-vision");
type ImageSegmenterInstance = Awaited<ReturnType<SegmenterModule["ImageSegmenter"]["createFromOptions"]>>;
type SegmenterInput = HTMLImageElement | HTMLCanvasElement | HTMLVideoElement | ImageBitmap;

let segmenterPromise: Promise<ImageSegmenterInstance | undefined> | undefined;

export async function initializePersonSegmenter(): Promise<ImageSegmenterInstance | undefined> {
  if (!segmenterPromise) {
    segmenterPromise = createSegmenter();
  }

  return segmenterPromise;
}

export async function segmentPerson(source: SegmenterInput): Promise<SegmenterResult> {
  const width = getSourceWidth(source);
  const height = getSourceHeight(source);

  try {
    const segmenter = await initializePersonSegmenter();
    if (!segmenter) {
      return createFallbackResult(width, height, "MediaPipe nao carregou. O template sera aplicado sem recorte.");
    }

    const result = segmenter.segment(source);
    const maskResult = result.categoryMask ? createImageDataFromMask(result.categoryMask, width, height) : undefined;
    result.categoryMask?.close();

    if (!maskResult) {
      return createFallbackResult(width, height, "A segmentacao nao retornou mascara. O template sera aplicado sem recorte.");
    }

    return {
      mask: maskResult.imageData,
      debugMaskDataUrl: maskResult.debugDataUrl,
      invertedMask: maskResult.inverted,
      width,
      height,
      didSegment: true,
    };
  } catch (error) {
    return createFallbackResult(
      width,
      height,
      error instanceof Error
        ? `MediaPipe nao processou a foto: ${error.message}`
        : "MediaPipe nao processou a foto. O template sera aplicado sem recorte.",
    );
  }
}

async function createSegmenter(): Promise<ImageSegmenterInstance | undefined> {
  try {
    const { FilesetResolver, ImageSegmenter } = await import("@mediapipe/tasks-vision");
    const vision = await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm",
    );

    return ImageSegmenter.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath:
          "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite",
      },
      runningMode: "IMAGE",
      outputCategoryMask: true,
    });
  } catch {
    return undefined;
  }
}

function createImageDataFromMask(
  mask: unknown,
  fallbackWidth: number,
  fallbackHeight: number,
): { imageData: ImageData; debugDataUrl: string; inverted: boolean } | undefined {
  const mediapipeMask = mask as {
    width?: number;
    height?: number;
    getAsUint8Array?: () => Uint8Array;
    getAsFloat32Array?: () => Float32Array;
  };

  const width = mediapipeMask.width ?? fallbackWidth;
  const height = mediapipeMask.height ?? fallbackHeight;
  const pixels = mediapipeMask.getAsUint8Array?.() ?? mediapipeMask.getAsFloat32Array?.();
  if (!pixels?.length) return undefined;

  const personWhenBright = buildCandidateMask(pixels, width, height, "bright");
  const personWhenDark = buildCandidateMask(pixels, width, height, "dark");
  const selected = scoreCandidate(personWhenDark, width, height) > scoreCandidate(personWhenBright, width, height)
    ? { alpha: personWhenDark, inverted: true }
    : { alpha: personWhenBright, inverted: false };

  const imageData = new ImageData(width, height);
  for (let index = 0; index < width * height; index += 1) {
    const offset = index * 4;
    imageData.data[offset] = 255;
    imageData.data[offset + 1] = 255;
    imageData.data[offset + 2] = 255;
    imageData.data[offset + 3] = selected.alpha[index] ?? 0;
  }

  return {
    imageData,
    debugDataUrl: createDebugMaskDataUrl(imageData),
    inverted: selected.inverted,
  };
}

function buildCandidateMask(
  pixels: Uint8Array | Float32Array,
  width: number,
  height: number,
  mode: "bright" | "dark",
): Uint8ClampedArray {
  const alpha = new Uint8ClampedArray(width * height);
  const threshold = pixels instanceof Float32Array ? 0.5 : 0.5;

  for (let index = 0; index < width * height; index += 1) {
    const rawValue = pixels[index] ?? 0;
    const value = pixels instanceof Float32Array ? rawValue : rawValue > 0 ? 1 : 0;
    const isPerson = mode === "bright" ? value >= threshold : value < threshold;
    alpha[index] = isPerson ? 255 : 0;
  }

  return alpha;
}

function scoreCandidate(alpha: Uint8ClampedArray, width: number, height: number): number {
  let total = 0;
  let center = 0;
  let edge = 0;
  let centerCount = 0;
  let edgeCount = 0;

  const centerLeft = width * 0.28;
  const centerRight = width * 0.72;
  const centerTop = height * 0.16;
  const centerBottom = height * 0.88;
  const edgeSizeX = width * 0.12;
  const edgeSizeY = height * 0.1;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const isOpaque = (alpha[y * width + x] ?? 0) > 0;
      if (isOpaque) total += 1;

      if (x >= centerLeft && x <= centerRight && y >= centerTop && y <= centerBottom) {
        centerCount += 1;
        if (isOpaque) center += 1;
      }

      if (x < edgeSizeX || x > width - edgeSizeX || y < edgeSizeY || y > height - edgeSizeY) {
        edgeCount += 1;
        if (isOpaque) edge += 1;
      }
    }
  }

  const coverage = total / (width * height);
  const centerDensity = center / Math.max(centerCount, 1);
  const edgeDensity = edge / Math.max(edgeCount, 1);
  const coveragePenalty = coverage < 0.03 || coverage > 0.82 ? 1.2 : Math.abs(coverage - 0.34);

  return centerDensity * 2.2 - edgeDensity * 1.35 - coveragePenalty;
}

function createDebugMaskDataUrl(mask: ImageData): string {
  const canvas = document.createElement("canvas");
  canvas.width = mask.width;
  canvas.height = mask.height;
  const context = canvas.getContext("2d");
  if (!context) return "";
  context.putImageData(mask, 0, 0);
  return canvas.toDataURL("image/png");
}

function createFallbackResult(width: number, height: number, error: string): SegmenterResult {
  return {
    width,
    height,
    didSegment: false,
    error,
  };
}

function getSourceWidth(source: SegmenterInput): number {
  if ("videoWidth" in source && source.videoWidth) return source.videoWidth;
  if ("naturalWidth" in source && source.naturalWidth) return source.naturalWidth;
  return source.width;
}

function getSourceHeight(source: SegmenterInput): number {
  if ("videoHeight" in source && source.videoHeight) return source.videoHeight;
  if ("naturalHeight" in source && source.naturalHeight) return source.naturalHeight;
  return source.height;
}
