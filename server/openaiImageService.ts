import fs from "node:fs/promises";
import { classifyOpenAIError, getOpenAIApiKey, getOpenAIImageModel, OpenAIServiceError, parseOpenAIErrorResponse } from "./openaiConfig";
import { buildImagePrompt } from "./promptBuilder";

type GenerateStyledImageParams = {
  imagePath: string;
  imageMimeType?: "image/png" | "image/jpeg" | "image/webp";
  style: string;
  customPrompt?: string;
};

export async function generateStyledImageWithOpenAI({ imagePath, imageMimeType = "image/png", style, customPrompt }: GenerateStyledImageParams): Promise<Buffer> {
  if (process.env.AI_MOCK_MODE?.toLowerCase() === "true") return fs.readFile(imagePath);

  const apiKey = getOpenAIApiKey();
  const imageModel = getOpenAIImageModel();
  const prompt = await buildImagePrompt(style, customPrompt);
  const image = await fs.readFile(imagePath);
  const form = new FormData();
  form.append("model", imageModel);
  form.append("prompt", prompt);
  form.append("image", new Blob([image], { type: imageMimeType }), `input.${imageMimeType.split("/")[1]}`);
  form.append("output_format", "png");

  try {
    const response = await fetch("https://api.openai.com/v1/images/edits", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
    });
    if (!response.ok) throw await parseOpenAIErrorResponse(response);
    const data = (await response.json()) as { data?: Array<{ b64_json?: string }> };
    const encoded = data.data?.[0]?.b64_json;
    if (!encoded) throw new OpenAIServiceError("empty_image_response", "A OpenAI respondeu sem retornar a imagem.");
    return Buffer.from(encoded, "base64");
  } catch (error) {
    throw classifyOpenAIError(error);
  }
}
