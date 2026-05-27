import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GeminiServiceError, formatGeminiDiagnosticsForLog, getGeminiApiKeyDiagnostics } from "./geminiConfig";
import { generateStyledImageWithGemini } from "./geminiImageService";
import {
  dataUrlToImageFile,
  getPublicDownloadPageUrl,
  getPublicFileUrl,
  getPublicHost,
  pngDataUrlToBuffer,
  saveImageFile,
  savePngFile,
} from "./uploadUtils";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");
const uploadsDir = path.join(__dirname, "uploads");
const port = Number(process.env.PORT ?? process.env.PHOTO_SERVER_PORT ?? 3000);

const app = express();

app.use(cors());
app.use(express.json({ limit: "20mb" }));
app.use("/uploads", express.static(uploadsDir));
app.use(express.static(path.join(projectRoot, "dist")));

type UploadPhotoBody = {
  imageDataUrl?: string;
};

type GenerateAiPhotoBody = {
  imageDataUrl?: string;
  style?: string;
  customPrompt?: string;
};

app.get("/api/health", (_request, response) => {
  response.json({
    ok: true,
    gemini: getGeminiApiKeyDiagnostics(),
  });
});

app.post("/api/photos", async (request, response) => {
  try {
    const { imageDataUrl } = request.body as UploadPhotoBody;
    if (!imageDataUrl) {
      response.status(400).json({ error: "Envie imageDataUrl." });
      return;
    }

    const imageBuffer = pngDataUrlToBuffer(imageDataUrl);
    const filename = await savePngFile(uploadsDir, "photo", imageBuffer);

    response.json({
      url: getPublicDownloadPageUrl(filename, port),
      imageUrl: getPublicFileUrl(filename, port),
    });
  } catch (error) {
    response.status(400).json({
      error: error instanceof Error ? error.message : "Nao foi possivel salvar a imagem.",
    });
  }
});

app.get("/download/:filename", (request, response) => {
  const filename = getSafePngFilename(request.params.filename);
  if (!filename) {
    response.status(404).send("Imagem nao encontrada.");
    return;
  }

  response.type("html").send(renderDownloadPage(filename, port));
});

app.get("/download/:filename/file", (request, response) => {
  const filename = getSafePngFilename(request.params.filename);
  if (!filename) {
    response.status(404).send("Imagem nao encontrada.");
    return;
  }

  response.download(path.join(uploadsDir, filename), "ska-tech-hub-foto.png");
});

app.post("/api/generate-ai-photo", async (request, response) => {
  let originalFilename: string | undefined;

  try {
    const { imageDataUrl, style, customPrompt } = request.body as GenerateAiPhotoBody;

    if (!imageDataUrl) {
      response.status(400).json({ success: false, error: "Envie imageDataUrl." });
      return;
    }

    if (!style) {
      response.status(400).json({ success: false, error: "Envie style." });
      return;
    }

    const originalImage = dataUrlToImageFile(imageDataUrl);
    originalFilename = await saveImageFile(uploadsDir, "original", originalImage);
    const imagePath = path.join(uploadsDir, originalFilename);
    const aiImageBuffer = await generateStyledImageWithGemini({
      imagePath,
      imageMimeType: originalImage.mimeType,
      style,
      customPrompt,
    });
    const aiFilename = await savePngFile(uploadsDir, "ai-photo", aiImageBuffer);

    response.json({
      success: true,
      imageUrl: getPublicFileUrl(aiFilename, port),
      aiGenerated: true,
    });
  } catch (error) {
    const geminiError = normalizeRouteError(error);
    console.warn(
      "Falha ao gerar imagem com IA. Usando foto original como fallback:",
      geminiError.kind,
      geminiError.message,
    );

    if (!originalFilename) {
      response.status(500).json({
        success: false,
        error: geminiError.message,
        errorKind: geminiError.kind,
      });
      return;
    }

    response.json({
      success: true,
      imageUrl: getPublicFileUrl(originalFilename, port),
      aiGenerated: false,
      warning: `${getFriendlyGeminiErrorMessage(geminiError)} Geramos uma versao local como alternativa.`,
      errorKind: geminiError.kind,
    });
  }
});

app.get("*", (_request, response) => {
  response.sendFile(path.join(projectRoot, "dist", "index.html"));
});

app.listen(port, "0.0.0.0", () => {
  console.log(`Servidor local do Fotos de IA em http://${getPublicHost()}:${port}`);
  console.log(formatGeminiDiagnosticsForLog());
});

function normalizeRouteError(error: unknown): GeminiServiceError {
  if (error instanceof GeminiServiceError) return error;

  return new GeminiServiceError(
    "unknown_error",
    error instanceof Error ? error.message : "Nao foi possivel gerar a imagem com IA.",
  );
}

function getFriendlyGeminiErrorMessage(error: GeminiServiceError): string {
  switch (error.kind) {
    case "missing_api_key":
      return "Chave Gemini ausente no backend. Verifique GEMINI_API_KEY no .env e reinicie o servidor.";
    case "invalid_api_key":
      return `Chave Gemini invalida: ${error.message}`;
    case "model_error":
      return "Modelo Gemini indisponivel ou incompativel com geracao de imagem. Verifique GEMINI_IMAGE_MODEL.";
    case "quota_error":
      return "Limite ou quota do Gemini excedido. Verifique billing, cota e limites do projeto Google.";
    case "network_error":
      return "Erro de rede ao chamar o Gemini. Verifique conexao, DNS ou bloqueios de firewall.";
    case "empty_image_response":
      return "O Gemini respondeu, mas nao retornou uma imagem.";
    case "unknown_error":
    default:
      return `A IA nao respondeu: ${error.message}`;
  }
}

function getSafePngFilename(value: string): string | undefined {
  if (!/^[a-z0-9-]+\.png$/i.test(value)) return undefined;
  return value;
}

function renderDownloadPage(filename: string, serverPort: number): string {
  const imageUrl = `/uploads/${filename}`;
  const downloadUrl = `/download/${filename}/file`;
  const publicDownloadUrl = getPublicDownloadPageUrl(filename, serverPort);

  return `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Sua foto esta pronta</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;800;900&display=swap" rel="stylesheet" />
    <style>
      :root {
        color: #ffffff;
        background: #123b5a;
        font-family: Montserrat, Arial, sans-serif;
        --blue: #0086c9;
        --blue-dark: #123b5a;
        --blue-deep: #0b2f4a;
        --orange: #ff8a18;
        --muted: #566778;
      }
      * { box-sizing: border-box; }
      body {
        position: relative;
        min-width: 320px;
        min-height: 100vh;
        margin: 0;
        padding: 20px;
        overflow-x: hidden;
        isolation: isolate;
        background:
          linear-gradient(152deg, transparent 0 36%, rgba(255, 138, 24, 0.48) 36.08% 36.2%, transparent 36.28%),
          linear-gradient(152deg, transparent 0 76%, rgba(255, 138, 24, 0.46) 76.08% 76.24%, transparent 76.32%),
          linear-gradient(145deg, var(--blue-dark) 0%, var(--blue-deep) 62%, #0f4f78 100%);
      }
      body::before {
        content: "";
        position: fixed;
        inset: 0;
        z-index: 0;
        pointer-events: none;
        background: linear-gradient(145deg, rgba(255, 138, 24, 0.95), rgba(255, 138, 24, 0.58));
        clip-path: polygon(0 0, 74% 0, 48% 38%, 0 60%);
      }
      body::after {
        content: "";
        position: fixed;
        left: -92px;
        top: 44%;
        z-index: 0;
        width: 320px;
        height: 138px;
        pointer-events: none;
        background: linear-gradient(135deg, var(--orange), #e96f00);
        clip-path: polygon(10% 0, 100% 0, 88% 100%, 0 100%);
        opacity: 0.9;
        transform: skewY(-27deg);
      }
      main { position: relative; z-index: 1; width: min(100%, 720px); margin: 0 auto; }
      header { padding: 10px 0 18px; }
      .brand { display: inline-flex; align-items: baseline; gap: 4px; padding: 8px 10px; border: 1px solid rgba(255, 138, 24, 0.36); border-radius: 8px; color: #ffffff; background: rgba(18, 59, 90, 0.78); box-shadow: 0 12px 30px rgba(0, 20, 38, 0.24); font-size: 0.95rem; font-weight: 650; text-transform: uppercase; }
      .brand strong { color: #ffffff; font-size: 1.18em; font-weight: 950; }
      .brand span, .brand em { color: var(--orange); font-style: normal; font-weight: 600; }
      .brand em { text-transform: none; }
      .brand b { margin-left: 4px; color: #ffffff; }
      h1 { margin: 10px 0 6px; color: #ffffff; font-size: clamp(2rem, 8vw, 4rem); line-height: 0.98; text-shadow: 0 4px 22px rgba(0, 20, 38, 0.38); }
      p { margin: 0; color: rgba(255, 255, 255, 0.9); font-size: 1.08rem; line-height: 1.4; }
      .actions { position: sticky; top: 0; z-index: 2; display: grid; gap: 10px; padding: 12px 0; background: linear-gradient(180deg, rgba(18, 59, 90, 0.92) 72%, rgba(18, 59, 90, 0)); }
      button, a {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-height: 64px;
        width: 100%;
        border: 1px solid rgba(0, 134, 201, 0.36);
        border-radius: 8px;
        padding: 16px 18px;
        color: #ffffff;
        background: linear-gradient(135deg, var(--blue), #00689d);
        font: inherit;
        font-size: 1.12rem;
        font-weight: 900;
        text-decoration: none;
      }
      button.secondary {
        color: #ffffff;
        border: 1px solid rgba(255, 138, 24, 0.42);
        background: rgba(18, 59, 90, 0.78);
      }
      button:hover, a:hover {
        border-color: rgba(255, 122, 0, 0.7);
        background: linear-gradient(135deg, var(--orange), #e96f00);
      }
      img {
        display: block;
        width: 100%;
        height: auto;
        margin-top: 10px;
        border: 1px solid rgba(0, 134, 201, 0.18);
        border-radius: 8px;
        background: #ffffff;
        box-shadow: 0 18px 42px rgba(18, 59, 90, 0.14);
      }
      small { display: block; margin: 12px 0 0; color: rgba(255, 255, 255, 0.74); overflow-wrap: anywhere; }
    </style>
  </head>
  <body>
    <main>
      <header>
        <div class="brand"><strong>SKA</strong><span>TECH</span><em>hub</em><b>»</b></div>
        <h1>Sua foto esta pronta!</h1>
        <p>Toque em baixar para salvar no celular. Se o download nao iniciar, use compartilhar.</p>
      </header>
      <div class="actions">
        <a href="${downloadUrl}" download="ska-tech-hub-foto.png">Baixar imagem</a>
        <button class="secondary" id="shareButton" type="button">Compartilhar imagem</button>
      </div>
      <img src="${imageUrl}" alt="Foto final gerada pelo Fotos de IA" />
      <small>${publicDownloadUrl}</small>
    </main>
    <script>
      const shareButton = document.getElementById("shareButton");
      shareButton.addEventListener("click", async () => {
        try {
          const response = await fetch("${imageUrl}");
          const blob = await response.blob();
          const file = new File([blob], "ska-tech-hub-foto.png", { type: blob.type || "image/png" });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file], title: "Foto SKA Tech Hub", text: "Minha foto do Fotos de IA." });
            return;
          }
          window.location.href = "${downloadUrl}";
        } catch {
          window.location.href = "${downloadUrl}";
        }
      });
    </script>
  </body>
</html>`;
}
