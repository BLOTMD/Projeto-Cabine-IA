import fs from "node:fs/promises";
import { classifyOpenAIError, getOpenAIApiKey, getOpenAIImageModel, OpenAIServiceError, parseOpenAIErrorResponse } from "./openaiConfig";
import { buildImagePrompt } from "./promptBuilder";
import type { ImageFileData } from "./uploadUtils";

type GenerateStyledImageParams = {
  imagePath: string;
  imageMimeType?: "image/png" | "image/jpeg" | "image/webp";
  style: string;
  customPrompt?: string;
};

export async function generateStyledImageWithOpenAI({ imagePath, imageMimeType = "image/png", style, customPrompt }: GenerateStyledImageParams): Promise<ImageFileData> {
  if (process.env.AI_MOCK_MODE?.toLowerCase() === "true") {
    const extension = imageMimeType === "image/webp" ? "webp" : imageMimeType === "image/jpeg" ? "jpg" : "png";
    return { buffer: await fs.readFile(imagePath), mimeType: imageMimeType, extension };
  }

  const apiKey = getOpenAIApiKey();
  const imageModel = getOpenAIImageModel();
  const prompt = await buildImagePrompt(style, customPrompt);
  const image = await fs.readFile(imagePath);
  const form = new FormData();
  form.append("model", imageModel);
  form.append("prompt", prompt);
  form.append("image", new Blob([image], { type: imageMimeType }), `input.${imageMimeType.split("/")[1]}`);
  // A qualidade/tamanho explicitos evitam que a API escolha automaticamente
  // uma resolucao ou qualidade mais cara para cada pedido.
  form.append("quality", getOpenAIImageQuality());
  form.append("size", process.env.OPENAI_IMAGE_SIZE?.trim() || "1024x1536");
  // JPEG is faster to encode and transfer than PNG for photographic edits.
  form.append("output_format", "jpeg");

  try {
    const response = await fetch("https://api.openai.com/v1/images/edits", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
      // Leave a little time for the local fallback to finish before the UI's 20s target.
      signal: AbortSignal.timeout(18_000),
    });
    if (!response.ok) throw await parseOpenAIErrorResponse(response);
    const data = (await response.json()) as { data?: Array<{ b64_json?: string }> };
    const encoded = data.data?.[0]?.b64_json;
    if (!encoded) throw new OpenAIServiceError("empty_image_response", "A OpenAI respondeu sem retornar a imagem.");
    return { buffer: Buffer.from(encoded, "base64"), mimeType: "image/jpeg", extension: "jpg" };
  } catch (error) {
    throw classifyOpenAIError(error);
  }
}

function getOpenAIImageQuality(): "low" | "medium" | "high" {
  const value = process.env.OPENAI_IMAGE_QUALITY?.trim().toLowerCase();
  if (value === "low" || value === "medium" || value === "high") return value;
  return "low";
}
