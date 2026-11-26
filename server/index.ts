import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { OpenAIServiceError, formatOpenAIDiagnosticsForLog, getOpenAIApiKeyDiagnostics } from "./openaiConfig";
import { generateStyledImageWithOpenAI } from "./openaiImageService";
import {
  cleanupGeneratedImages,
  dataUrlToImageFile,
  getPublicBaseUrl,
  getPublicDownloadPageUrl,
  getPublicFileUrl,
  getPublicHost,
  getPublicPhotoViewUrl,
  getPublicUploadUrl,
  listGeneratedImages,
  pngDataUrlToBuffer,
  saveGeneratedPngFile,
  saveImageFile,
  savePngFile,
} from "./uploadUtils";

dotenv.config();
dotenv.config({ path: ".env.local", override: true });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");
const uploadsDir = path.join(__dirname, "uploads");
const port = Number(process.env.PORT ?? process.env.PHOTO_SERVER_PORT ?? 3000);
const historyListLimit = 30;
const historyMaxListLimit = 60;
const historyKeepLimit = 100;

const app = express();

app.use(cors({
  origin: resolveCorsOrigin,
  methods: ["GET", "POST", "OPTIONS"],
  allowedHeaders: ["Content-Type"],
}));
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
    port,
    publicBaseUrl: getPublicBaseUrl(),
    publicHost: getPublicHost(),
    openai: getOpenAIApiKeyDiagnostics(),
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
    const savedImage = await saveGeneratedPngFile(uploadsDir, imageBuffer);
    void cleanupGeneratedImages(uploadsDir, historyKeepLimit).catch((error) => {
      console.warn("Nao foi possivel limpar historico de imagens geradas.", error);
    });
    const imageUrl = getPublicUploadUrl(savedImage.relativePath, port);
    const viewUrl = getPhotoViewUrlForRequest(savedImage.id, port, request.get("origin"));

    response.json({
      id: savedImage.id,
      url: viewUrl,
      imageUrl,
      viewUrl,
      createdAt: savedImage.createdAt,
      filename: savedImage.filename,
    });
  } catch (error) {
    response.status(400).json({
      error: error instanceof Error ? error.message : "Nao foi possivel salvar a imagem.",
    });
  }
});

function getPhotoViewUrlForRequest(id: string, serverPort: number, requestOrigin?: string): string {
  const configuredBaseUrl = getPublicBaseUrl();
  if (configuredBaseUrl) return `${configuredBaseUrl}/photo/${encodeURIComponent(id)}`;

  if (requestOrigin) {
    try {
      const origin = new URL(requestOrigin);
      if (!isLoopbackHost(origin.hostname) && isPrivateIpv4(origin.hostname)) {
        return `${origin.origin}/photo/${encodeURIComponent(id)}`;
      }
    } catch {
      // Invalid Origin falls back to the backend's detected network address.
    }
  }

  return getPublicPhotoViewUrl(id, serverPort);
}

function isLoopbackHost(hostname: string): boolean {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
}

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

  response.download(path.join(uploadsDir, filename), "foto-cabine-ia.png");
});

app.post("/api/generate-ai-photo", async (request, response) => {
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
    const originalFilename = await saveImageFile(uploadsDir, "original", originalImage);
    const imagePath = path.join(uploadsDir, originalFilename);
    const aiImage = await generateStyledImageWithOpenAI({
      imagePath,
      imageMimeType: originalImage.mimeType,
      style,
      customPrompt,
    });
    const aiFilename = await saveImageFile(uploadsDir, "ai-photo", aiImage);

    response.json({
      success: true,
      imageUrl: getPublicFileUrl(aiFilename, port),
      aiGenerated: true,
    });
  } catch (error) {
    const openAIError = normalizeRouteError(error);
    console.warn(
      "Falha ao gerar imagem com IA:",
      openAIError.kind,
      openAIError.message,
    );

    response.status(getHttpStatusForOpenAIError(openAIError)).json({
      success: false,
      aiGenerated: false,
      error: getFriendlyOpenAIErrorMessage(openAIError),
      errorKind: openAIError.kind,
    });
  }
});

app.get("/api/photos/history", async (request, response) => {
  const requestedLimit = Number(request.query.limit ?? historyListLimit);
  const limit = Number.isFinite(requestedLimit)
    ? Math.min(Math.max(Math.trunc(requestedLimit), 1), historyMaxListLimit)
    : historyListLimit;

  try {
    const images = await listGeneratedImages(uploadsDir, limit);
    response.json(
      images.map((image) => ({
        id: image.id,
        url: getPublicUploadUrl(image.relativePath, port),
        createdAt: image.createdAt,
        filename: image.filename,
      })),
    );
  } catch (error) {
    console.warn("Nao foi possivel listar historico de fotos.", error);
    response.status(500).json({ error: "Nao foi possivel listar o historico de fotos." });
  }
});

app.get("/photo/:id", async (request, response) => {
  const id = getSafeGeneratedPhotoId(request.params.id);
  if (!id || !(await generatedPhotoExists(id))) {
    response.status(404).type("html").send(renderPhotoPageNotFound());
    return;
  }

  response.type("html").send(renderGeneratedPhotoPage(id));
});

app.get("/photo/:id/file", async (request, response) => {
  const id = getSafeGeneratedPhotoId(request.params.id);
  if (!id || !(await generatedPhotoExists(id))) {
    response.status(404).send("Foto nao encontrada.");
    return;
  }

  response.download(getGeneratedPhotoFilePath(id), "foto-cabine-ia.png");
});

app.get("*", (_request, response) => {
  response.sendFile(path.join(projectRoot, "dist", "index.html"));
});

app.listen(port, "0.0.0.0", () => {
  console.log(`Servidor local do Fotos de IA em http://${getPublicHost()}:${port}`);
  console.log(formatOpenAIDiagnosticsForLog());
});

function resolveCorsOrigin(origin: string | undefined, callback: (error: Error | null, allow?: boolean) => void): void {
  if (!origin || isAllowedFrontendOrigin(origin)) {
    callback(null, true);
    return;
  }

  callback(new Error(`Origem nao permitida pelo CORS: ${origin}`));
}

function isAllowedFrontendOrigin(origin: string): boolean {
  const configuredOrigins = (process.env.FRONTEND_ORIGINS ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);

  if (configuredOrigins.includes(origin)) return true;

  try {
    const url = new URL(origin);
    if (url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "::1") return true;
    if (url.hostname.endsWith(".trycloudflare.com") || url.hostname.endsWith(".pages.dev")) return true;
    if (url.protocol === "http:" && isPrivateIpv4(url.hostname)) return true;
  } catch {
    return false;
  }

  return false;
}

function isPrivateIpv4(hostname: string): boolean {
  const parts = hostname.split(".").map((part) => Number(part));
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) {
    return false;
  }

  const [first, second] = parts;
  return (
    first === 10 ||
    (first === 172 && second >= 16 && second <= 31) ||
    (first === 192 && second === 168) ||
    (first === 169 && second === 254)
  );
}

function normalizeRouteError(error: unknown): OpenAIServiceError {
  if (error instanceof OpenAIServiceError) return error;

  return new OpenAIServiceError(
    "unknown_error",
    error instanceof Error ? error.message : "Nao foi possivel gerar a imagem com IA.",
  );
}

function getFriendlyOpenAIErrorMessage(error: OpenAIServiceError): string {
  switch (error.kind) {
    case "missing_api_key":
      return "Chave OpenAI ausente no backend. Configure OPENAI_API_KEY no .env e reinicie o servidor.";
    case "invalid_api_key":
      return `Chave OpenAI invalida: ${error.message}`;
    case "model_error":
      return "Modelo OpenAI indisponivel ou incompativel com edicao de imagem. Verifique OPENAI_IMAGE_MODEL.";
    case "quota_error":
      return "Limite, credito ou quota da OpenAI excedido. Verifique billing e limites do projeto.";
    case "network_error":
      return "Erro de rede ao chamar a OpenAI. Verifique conexao, DNS ou bloqueios de firewall.";
    case "empty_image_response":
      return "A OpenAI respondeu, mas nao retornou uma imagem.";
    case "unknown_error":
    default:
      return `A IA nao respondeu: ${error.message}`;
  }
}

function getHttpStatusForOpenAIError(error: OpenAIServiceError): number {
  switch (error.kind) {
    case "invalid_api_key":
      return 401;
    case "missing_api_key":
      return 500;
    case "quota_error":
      return 429;
    case "model_error":
    case "network_error":
    case "empty_image_response":
      return 502;
    case "unknown_error":
    default:
      return 500;
  }
}

function getSafePngFilename(value: string): string | undefined {
  if (!/^[a-z0-9-]+\.png$/i.test(value)) return undefined;
  return value;
}

function getSafeGeneratedPhotoId(value: string): string | undefined {
  if (!/^generated-\d{8}-\d{6}-[a-z0-9]{6}$/i.test(value)) return undefined;
  return value;
}

function getGeneratedPhotoFilename(id: string): string {
  return `${id}.png`;
}

function getGeneratedPhotoFilePath(id: string): string {
  return path.join(uploadsDir, "generated", getGeneratedPhotoFilename(id));
}

async function generatedPhotoExists(id: string): Promise<boolean> {
  try {
    const stats = await fs.stat(getGeneratedPhotoFilePath(id));
    return stats.isFile();
  } catch {
    return false;
  }
}

function renderGeneratedPhotoPage(id: string): string {
  const filename = getGeneratedPhotoFilename(id);
  const imageUrl = `/uploads/generated/${encodeURIComponent(filename)}`;
  const downloadUrl = `/photo/${encodeURIComponent(id)}/file`;
  const publicViewUrl = getPublicPhotoViewUrl(id, port);

  return renderPhotoViewPage({
    title: "Sua foto esta pronta!",
    message: "Toque em baixar para salvar a imagem final no celular.",
    imageUrl,
    downloadUrl,
    publicUrl: publicViewUrl,
    showImage: true,
  });
}

function renderPhotoPageNotFound(): string {
  return renderPhotoViewPage({
    title: "Foto nao encontrada",
    message: "A imagem pode ter expirado ou sido removida do servidor.",
    imageUrl: "",
    downloadUrl: "",
    publicUrl: "",
    showImage: false,
  });
}

function renderPhotoViewPage({
  title,
  message,
  imageUrl,
  downloadUrl,
  publicUrl,
  showImage,
}: {
  title: string;
  message: string;
  imageUrl: string;
  downloadUrl: string;
  publicUrl: string;
  showImage: boolean;
}): string {
  const safeTitle = escapeHtml(title);
  const safeMessage = escapeHtml(message);
  const imageMarkup = showImage
    ? `<figure class="photo-frame"><img src="${imageUrl}" alt="Foto final gerada pelo Fotos de IA" /></figure>`
    : `<div class="empty-state" role="status">Foto indisponivel.</div>`;
  const actionMarkup = showImage
    ? `<button id="downloadButton" type="button">Baixar imagem</button>`
    : "";
  const publicUrlMarkup = publicUrl ? `<small>${escapeHtml(publicUrl)}</small>` : "";

  return `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${safeTitle}</title>
    <style>
      :root {
        color: #ffffff;
        background: #123b5a;
        font-family: Montserrat, Arial, sans-serif;
        --blue: #0086c9;
        --blue-dark: #123b5a;
        --blue-deep: #0b2f4a;
        --orange: #ff8a18;
        --orange-dark: #e96f00;
        --muted: #d7e9f5;
        --panel: rgba(7, 43, 72, 0.82);
      }
      * { box-sizing: border-box; }
      html { min-width: 320px; min-height: 100%; }
      body {
        position: relative;
        min-width: 320px;
        min-height: 100vh;
        margin: 0;
        padding: max(16px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right)) max(18px, env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left));
        overflow-x: hidden;
        isolation: isolate;
        background:
          linear-gradient(152deg, transparent 0 30%, rgba(255, 138, 24, 0.55) 30.08% 30.2%, transparent 30.28%),
          linear-gradient(152deg, transparent 0 56%, rgba(0, 134, 201, 0.45) 56.08% 56.22%, transparent 56.3%),
          linear-gradient(152deg, transparent 0 74%, rgba(255, 138, 24, 0.46) 74.08% 74.24%, transparent 74.32%),
          linear-gradient(145deg, var(--blue-dark) 0%, var(--blue-deep) 62%, #0f4f78 100%);
      }
      body::before {
        content: "";
        position: fixed;
        inset: 0;
        z-index: 0;
        pointer-events: none;
        background: linear-gradient(145deg, rgba(255, 138, 24, 0.95), rgba(255, 138, 24, 0.58));
        clip-path: polygon(0 0, 66% 0, 43% 44%, 0 70%);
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
        background: linear-gradient(135deg, var(--orange), var(--orange-dark));
        clip-path: polygon(10% 0, 100% 0, 88% 100%, 0 100%);
        opacity: 0.9;
        transform: skewY(-27deg);
      }
      main {
        position: relative;
        z-index: 1;
        display: grid;
        gap: 18px;
        width: min(100%, 760px);
        min-height: calc(100svh - 34px);
        margin: 0 auto;
        align-content: center;
        padding: 10px 0;
      }
      header { padding: 4px 0 2px; }
      .brand {
        display: inline-flex;
        align-items: baseline;
        gap: 4px;
        padding: 8px 10px;
        border: 1px solid rgba(255, 138, 24, 0.36);
        border-radius: 8px;
        color: #ffffff;
        background: rgba(18, 59, 90, 0.78);
        box-shadow: 0 12px 30px rgba(0, 20, 38, 0.24);
        font-size: 0.95rem;
        font-weight: 650;
        text-transform: uppercase;
      }
      .brand strong { color: #ffffff; font-size: 1.18em; font-weight: 950; }
      .brand span, .brand em { color: var(--orange); font-style: normal; font-weight: 600; }
      .brand em { text-transform: none; }
      .brand b { margin-left: 4px; color: #ffffff; font-family: Arial, sans-serif; }
      h1 {
        margin: 12px 0 6px;
        color: #ffffff;
        font-size: clamp(2rem, 9vw, 4rem);
        line-height: 0.98;
        letter-spacing: 0;
        text-shadow: 0 4px 22px rgba(0, 20, 38, 0.38);
      }
      p { margin: 0; color: rgba(255, 255, 255, 0.9); font-size: clamp(0.96rem, 3.8vw, 1.15rem); line-height: 1.4; }
      .photo-frame,
      .empty-state {
        margin: 0;
        padding: clamp(0.55rem, 2.6vw, 0.85rem);
        border: 1px solid rgba(255, 138, 24, 0.34);
        border-radius: 18px;
        background:
          linear-gradient(145deg, rgba(255, 138, 24, 0.08), transparent 42%),
          var(--panel);
        box-shadow: 0 24px 60px rgba(0, 20, 38, 0.38);
        backdrop-filter: blur(10px);
      }
      .empty-state {
        display: grid;
        min-height: 220px;
        place-items: center;
        color: var(--muted);
        font-weight: 800;
      }
      img {
        display: block;
        width: 100%;
        max-height: min(66vh, 760px);
        object-fit: contain;
        border: 1px solid rgba(0, 134, 201, 0.18);
        border-radius: 12px;
        background: transparent;
      }
      .actions {
        position: sticky;
        bottom: 0;
        z-index: 2;
        display: grid;
        gap: 10px;
        padding: 6px 0 max(8px, env(safe-area-inset-bottom));
      }
      button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-height: 58px;
        width: 100%;
        border: 1px solid rgba(0, 134, 201, 0.36);
        border-radius: 14px;
        padding: 16px 18px;
        color: #ffffff;
        background: linear-gradient(135deg, var(--orange), var(--orange-dark));
        box-shadow: 0 14px 30px rgba(0, 20, 38, 0.24);
        font: inherit;
        font-size: 1.12rem;
        font-weight: 900;
        cursor: pointer;
        transition: transform 150ms ease, filter 150ms ease, box-shadow 150ms ease;
      }
      button:hover {
        border-color: rgba(255, 122, 0, 0.7);
        background: linear-gradient(135deg, #ff9d36, var(--orange));
        transform: translateY(-1px);
        box-shadow: 0 18px 36px rgba(0, 20, 38, 0.34);
      }
      button:focus-visible { outline: 3px solid #ffffff; outline-offset: 3px; }
      .download-status { min-height: 1.2rem; color: rgba(255, 255, 255, 0.84); font-size: 0.88rem; text-align: center; }
      .download-status:empty { display: none; }
      small { display: block; color: rgba(255, 255, 255, 0.74); overflow-wrap: anywhere; font-size: 0.75rem; text-align: center; }
      @media (max-width: 520px) {
        main { min-height: calc(100svh - 30px); align-content: start; gap: 14px; }
        h1 { margin-top: 10px; }
        img { max-height: 58vh; }
        .photo-frame { padding: 0.45rem; }
      }
      @media (prefers-reduced-motion: reduce) { *, *::before, *::after { scroll-behavior: auto !important; transition-duration: 0.01ms !important; } }
    </style>
  </head>
  <body>
    <main>
      <header>
        <div class="brand"><strong>SKA</strong><span>TECH</span><em>hub</em><b>&raquo;</b></div>
        <h1>${safeTitle}</h1>
        <p>${safeMessage}</p>
      </header>
      ${imageMarkup}
      <div class="actions">
        ${actionMarkup}
        <p class="download-status" id="downloadStatus" aria-live="polite"></p>
      </div>
      ${publicUrlMarkup}
    </main>
    <script>
      const downloadButton = document.getElementById("downloadButton");
      const downloadStatus = document.getElementById("downloadStatus");
      const imageUrl = ${JSON.stringify(imageUrl)};
      const downloadUrl = ${JSON.stringify(downloadUrl)};
      const filename = "foto-cabine-ia.png";

      downloadButton?.addEventListener("click", async () => {
        downloadStatus.textContent = "";
        try {
          const response = await fetch(imageUrl, { cache: "no-store" });
          if (!response.ok) throw new Error("Imagem indisponivel.");
          const blob = await response.blob();
          const objectUrl = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = objectUrl;
          link.download = filename;
          document.body.append(link);
          link.click();
          link.remove();
          window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
        } catch {
          downloadStatus.textContent = "Abrindo download direto...";
          window.location.href = downloadUrl;
        }
      });
    </script>
  </body>
</html>`;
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
        <a href="${downloadUrl}" download="foto-cabine-ia.png">Baixar imagem</a>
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
          const file = new File([blob], "foto-cabine-ia.png", { type: blob.type || "image/png" });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file], title: "Foto Cabine IA", text: "Minha foto do Fotos de IA." });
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

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
