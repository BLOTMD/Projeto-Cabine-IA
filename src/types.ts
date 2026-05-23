export type AppScreen =
  | "home"
  | "camera"
  | "style-selection"
  | "processing"
  | "result"
  | "error";

export type CapturedPhoto = {
  dataUrl: string;
  createdAt: number;
};

export type AIStyle = {
  id: string;
  title: string;
  description: string;
  prompt: string;
};

export type GeneratedImageResult = {
  originalImageUrl: string;
  generatedImageUrl: string;
  fallbackImageUrl: string;
  downloadUrl: string;
  prompt: string;
  style: AIStyle;
  createdAt: number;
};
