import fs from "node:fs/promises";
import {
  GeminiServiceError,
  classifyGeminiError,
  getGeminiApiKey,
  getGeminiImageModel,
  parseGeminiErrorResponse,
} from "./geminiConfig";
import { buildImagePrompt } from "./promptBuilder";

type GenerateStyledImageParams = {
  imagePath: string;
  imageMimeType?: "image/png" | "image/jpeg" | "image/webp";
  style: string;
  customPrompt?: string;
};

export async function generateStyledImageWithGemini({
  imagePath,
  imageMimeType = "image/png",
  style,
  customPrompt,
}: GenerateStyledImageParams): Promise<Buffer> {
  if (process.env.AI_MOCK_MODE?.toLowerCase() === "true") {
    return fs.readFile(imagePath);
  }

  const apiKey = getGeminiApiKey();
  const model = getGeminiImageModel();
  const prompt = await buildImagePrompt(style, customPrompt);
  const imageBase64 = await fs.readFile(imagePath, "base64");

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              {
                inline_data: {
                  mime_type: imageMimeType,
                  data: imageBase64,
                },
              },
              { text: prompt },
            ],
          },
        ],
        generationConfig: {
          responseModalities: ["Image"],
        },
      }),
    });

    if (!response.ok) {
      throw await parseGeminiErrorResponse(response);
    }

    const data = (await response.json()) as GeminiGenerateContentResponse;
    const imagePart = data.candidates?.[0]?.content?.parts?.find(
      (part) => part.inlineData?.data || part.inline_data?.data,
    );
    const generatedBase64 =
      imagePart?.inlineData?.data ?? imagePart?.inline_data?.data;

    if (!generatedBase64) {
      throw new GeminiServiceError("empty_image_response", "O Gemini respondeu, mas nao retornou imagem em base64.");
    }

    return Buffer.from(generatedBase64, "base64");
  } catch (error) {
    throw classifyGeminiError(error);
  }
}

type GeminiGenerateContentResponse = {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        inlineData?: {
          data?: string;
        };
        inline_data?: {
          data?: string;
        };
      }>;
    };
  }>;
};
