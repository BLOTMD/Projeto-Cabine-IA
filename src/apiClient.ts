import type { AIStyle, CapturedPhoto, GeneratedImageResult } from "./types";

type GenerateImageResponse = {
  generatedImageUrl: string;
  downloadUrl?: string;
  error?: string;
};

export async function generateImageWithAI(
  photo: CapturedPhoto,
  style: AIStyle,
): Promise<GeneratedImageResult> {
  const createdAt = Date.now();
  const prompt = buildGeminiPrompt(style);
  const generated = await generateImageWithGemini(photo.dataUrl, style.id, prompt);

  return {
    originalImageUrl: photo.dataUrl,
    generatedImageUrl: generated.generatedImageUrl,
    fallbackImageUrl: generated.generatedImageUrl,
    downloadUrl: generated.downloadUrl ?? generated.generatedImageUrl,
    prompt,
    style,
    createdAt,
  };
}

async function generateImageWithGemini(
  imageDataUrl: string,
  styleId: string,
  prompt: string,
): Promise<GenerateImageResponse> {
  const response = await fetch("/api/generate-image", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      imageDataUrl,
      styleId,
      prompt,
    }),
  });

  const data = await readJsonResponse(response);

  if (!response.ok) {
    throw new Error(data.error ?? "Nao foi possivel gerar a imagem com o Gemini.");
  }

  if (!data.generatedImageUrl) {
    throw new Error("O backend nao retornou a URL local da imagem gerada.");
  }

  return data;
}

async function readJsonResponse(response: Response): Promise<GenerateImageResponse> {
  const text = await response.text();

  if (!text) {
    return {
      generatedImageUrl: "",
      error: "O backend nao respondeu. Verifique se o projeto esta rodando com npm run dev:all.",
    };
  }

  try {
    return JSON.parse(text) as GenerateImageResponse;
  } catch {
    return {
      generatedImageUrl: "",
      error: "A resposta do backend nao veio em JSON.",
    };
  }
}

function buildGeminiPrompt(style: AIStyle): string {
  return [
    `High quality ${style.title} event photo booth portrait.`,
    style.prompt,
    "Use the captured photo as the identity reference and preserve the person.",
    "Professional lighting, sharp image, clean background, vertical event photo booth result.",
    "No text, no logo, no watermark.",
  ].join(" ");
}
