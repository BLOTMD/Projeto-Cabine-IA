export type QualityMode = "economy" | "normal" | "high";

export const QUALITY_MODE: QualityMode = "economy";

export const IMAGE_QUALITY_SETTINGS: Record<
  QualityMode,
  {
    maxWidth: number;
    mimeType: "image/jpeg" | "image/webp";
    quality: number;
  }
> = {
  economy: {
    maxWidth: 1024,
    mimeType: "image/jpeg",
    quality: 0.8,
  },
  normal: {
    maxWidth: 1280,
    mimeType: "image/jpeg",
    quality: 0.85,
  },
  high: {
    maxWidth: 1600,
    mimeType: "image/jpeg",
    quality: 0.9,
  },
};
