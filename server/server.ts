import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");
const generatedDir = path.join(__dirname, "storage", "generated");
const port = Number(process.env.PORT ?? 3001);
const imageModel = process.env.GEMINI_IMAGE_MODEL ?? "gemini-2.5-flash-image";

const app = express();

app.use(cors());
app.use(express.json({ limit: "25mb" }));
app.use("/generated", express.static(generatedDir));
app.use(express.static(path.join(projectRoot, "dist")));

type GenerateImageBody = {
  imageDataUrl?: string;
  styleId?: string;
  prompt?: string;
};

app.get("/api/health", (_request, response) => {
  response.json({ ok: true });
});

app.post("/api/generate-image", async (request, response) => {
  try {
    const { imageDataUrl, styleId, prompt } = request.body as GenerateImageBody;

    if (!imageDataUrl || !styleId || !prompt) {
      response.status(400).json({ error: "Envie imageDataUrl, styleId e prompt." });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      response.status(500).json({ error: "GEMINI_API_KEY nao foi configurada no backend." });
      return;
    }

    await fs.mkdir(generatedDir, { recursive: true });

    const inputImage = dataUrlToBuffer(imageDataUrl);
    const editPrompt = buildImagePrompt(prompt);
    const imageBase64 = await generateImageWithGemini(apiKey, imageModel, editPrompt, inputImage);

    if (!imageBase64) {
      throw new Error("A API nao retornou uma imagem em base64.");
    }

    const filename = `${Date.now()}-${safeStyleId(styleId)}.png`;
    const outputPath = path.join(generatedDir, filename);
    await fs.writeFile(outputPath, Buffer.from(imageBase64, "base64"));

    const publicUrl = getPublicGeneratedUrl(request, filename);

    response.json({
      generatedImageUrl: publicUrl,
      downloadUrl: publicUrl,
    });
  } catch (error) {
    console.error(error);
    response.status(500).json({
      error: getFriendlyGeminiError(error),
    });
  }
});

app.get("*", (_request, response) => {
  response.sendFile(path.join(projectRoot, "dist", "index.html"));
});

app.listen(port, () => {
  console.log(`Servidor da Cabine IA rodando em http://127.0.0.1:${port}`);
});

function dataUrlToBuffer(dataUrl: string): { buffer: Buffer; extension: string; mimeType: string } {
  const match = dataUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,(.+)$/);

  if (!match) {
    throw new Error("Formato de imagem invalido.");
  }

  const mimeType = match[1] === "image/jpg" ? "image/jpeg" : match[1];
  return {
    buffer: Buffer.from(match[2], "base64"),
    extension: getImageExtension(mimeType),
    mimeType,
  };
}

function getImageExtension(mimeType: string): string {
  if (mimeType === "image/jpeg") return "jpg";
  if (mimeType === "image/webp") return "webp";
  return "png";
}

function buildImagePrompt(stylePrompt: string): string {
  return [
    "Transform the person in the provided photo into a polished event photo booth portrait.",
    "Preserve the person's identity, general pose, face structure, and expression.",
    "Create a clean vertical result with professional lighting, sharp details, and a finished downloadable look.",
    "Do not add logos, visible text, watermarks, offensive elements, or extra people.",
    `Estilo escolhido: ${stylePrompt}`,
  ].join(" ");
}

type GeminiInlinePart = {
  inlineData?: {
    mimeType?: string;
    data?: string;
  };
  inline_data?: {
    mime_type?: string;
    data?: string;
  };
};

type GeminiGenerateContentResponse = {
  candidates?: Array<{
    content?: {
      parts?: GeminiInlinePart[];
    };
  }>;
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
};

async function generateImageWithGemini(
  apiKey: string,
  model: string,
  prompt: string,
  inputImage: { buffer: Buffer; mimeType: string },
): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const apiResponse = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inline_data: {
                mime_type: inputImage.mimeType,
                data: inputImage.buffer.toString("base64"),
              },
            },
          ],
        },
      ],
      generationConfig: {
        responseModalities: ["TEXT", "IMAGE"],
      },
    }),
    signal: AbortSignal.timeout(120000),
  });

  const responseText = await apiResponse.text();
  const data = parseGeminiResponse(responseText);

  if (!apiResponse.ok) {
    throw new GeminiApiError(apiResponse.status, data.error?.message ?? responseText);
  }

  if (data.error?.message) {
    throw new GeminiApiError(data.error.code ?? apiResponse.status, data.error.message);
  }

  for (const candidate of data.candidates ?? []) {
    for (const part of candidate.content?.parts ?? []) {
      const inlineData = part.inlineData ?? part.inline_data;
      if (inlineData?.data) {
        return inlineData.data;
      }
    }
  }

  throw new Error("O Gemini respondeu, mas nao retornou uma imagem.");
}

function parseGeminiResponse(responseText: string): GeminiGenerateContentResponse {
  try {
    return JSON.parse(responseText) as GeminiGenerateContentResponse;
  } catch {
    return {};
  }
}

function safeStyleId(styleId: string): string {
  return styleId.replace(/[^a-z0-9-]/gi, "").toLowerCase() || "estilo";
}

function getPublicGeneratedUrl(request: express.Request, filename: string): string {
  const protocol = request.headers["x-forwarded-proto"]?.toString() ?? request.protocol;
  const host = request.get("host") ?? `127.0.0.1:${port}`;
  return `${protocol}://${host}/generated/${filename}`;
}

class GeminiApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

function getFriendlyGeminiError(error: unknown): string {
  if (error instanceof GeminiApiError) {
    if (error.status === 400) return `O Gemini recusou a imagem ou os parametros enviados: ${error.message}`;
    if (error.status === 401 || error.status === 403) {
      return "A chave do Gemini foi recusada. Verifique a GEMINI_API_KEY no arquivo .env e se a API esta ativada.";
    }
    if (error.status === 429) {
      return "O Gemini recusou por limite de uso ou cota insuficiente. Verifique a cota da conta no Google AI Studio.";
    }
    return `Erro do Gemini (${error.status}): ${error.message}`;
  }

  if (error instanceof Error) return error.message;

  return "Nao foi possivel gerar a imagem com IA.";
}
