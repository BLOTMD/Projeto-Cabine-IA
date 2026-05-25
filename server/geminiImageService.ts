import fs from "node:fs/promises";
import { GoogleGenAI, Modality, createPartFromBase64 } from "@google/genai";
import { buildImagePrompt } from "./promptBuilder";

type GenerateStyledImageParams = {
  imagePath: string;
  style: string;
};

export async function generateStyledImageWithGemini({
  imagePath,
  style,
}: GenerateStyledImageParams): Promise<Buffer> {
  if (process.env.AI_MOCK_MODE?.toLowerCase() === "true") {
    return fs.readFile(imagePath);
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY nao foi configurada no backend.");
  }

  const client = new GoogleGenAI({ apiKey });
  const model = process.env.GEMINI_IMAGE_MODEL?.trim() || "gemini-2.5-flash-image";
  const prompt = await buildImagePrompt(style);
  const imageBase64 = await fs.readFile(imagePath, "base64");

  try {
    const response = await client.models.generateContent({
      model,
      contents: [
        {
          role: "user",
          parts: [
            { text: prompt },
            createPartFromBase64(imageBase64, "image/png"),
          ],
        },
      ],
      config: {
        responseModalities: [Modality.IMAGE],
      },
    });

    const generatedBase64 =
      response.data ??
      response.candidates?.[0]?.content?.parts?.find((part) => part.inlineData?.data)?.inlineData?.data;

    if (!generatedBase64) {
      throw new Error("O Gemini nao retornou imagem em base64.");
    }

    return Buffer.from(generatedBase64, "base64");
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`Gemini nao gerou a imagem: ${formatGeminiError(error.message)}`);
    }

    throw new Error("Gemini nao gerou a imagem.");
  }
}

function formatGeminiError(message: string): string {
  try {
    const parsed = JSON.parse(message) as { error?: { message?: string } };
    return parsed.error?.message ?? message;
  } catch {
    return message;
  }
}
