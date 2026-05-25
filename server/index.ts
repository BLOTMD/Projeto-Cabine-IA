import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { generateStyledImageWithGemini } from "./geminiImageService";
import { getPublicDownloadPageUrl, getPublicFileUrl, getPublicHost, pngDataUrlToBuffer, savePngFile } from "./uploadUtils";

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
};

app.get("/api/health", (_request, response) => {
  response.json({ ok: true });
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
  try {
    const { imageDataUrl, style } = request.body as GenerateAiPhotoBody;

    if (!imageDataUrl) {
      response.status(400).json({ success: false, error: "Envie imageDataUrl." });
      return;
    }

    if (!style) {
      response.status(400).json({ success: false, error: "Envie style." });
      return;
    }

    const originalBuffer = pngDataUrlToBuffer(imageDataUrl);
    const originalFilename = await savePngFile(uploadsDir, "original", originalBuffer);
    const imagePath = path.join(uploadsDir, originalFilename);
    const aiImageBuffer = await generateStyledImageWithGemini({ imagePath, style });
    const aiFilename = await savePngFile(uploadsDir, "ai-photo", aiImageBuffer);

    response.json({
      success: true,
      imageUrl: getPublicFileUrl(aiFilename, port),
    });
  } catch (error) {
    console.error(
      "Falha ao gerar imagem com IA:",
      error instanceof Error ? error.message : "Erro desconhecido.",
    );
    response.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : "Nao foi possivel gerar a imagem com IA.",
    });
  }
});

app.get("*", (_request, response) => {
  response.sendFile(path.join(projectRoot, "dist", "index.html"));
});

app.listen(port, "0.0.0.0", () => {
  console.log(`Servidor local da Cabine IA em http://${getPublicHost()}:${port}`);
});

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
    <style>
      :root { color: #f7fbff; background: #070911; font-family: Inter, Arial, sans-serif; }
      * { box-sizing: border-box; }
      body {
        min-width: 320px;
        min-height: 100vh;
        margin: 0;
        padding: 20px;
        background:
          radial-gradient(circle at 20% 10%, rgba(56, 232, 255, 0.18), transparent 22rem),
          radial-gradient(circle at 90% 0%, rgba(109, 255, 179, 0.16), transparent 22rem),
          linear-gradient(135deg, #070911, #101426 52%, #061015);
      }
      main { width: min(100%, 720px); margin: 0 auto; }
      header { padding: 10px 0 18px; }
      .brand { color: #6dffb3; font-size: 0.88rem; font-weight: 900; text-transform: uppercase; }
      h1 { margin: 10px 0 6px; font-size: clamp(2rem, 8vw, 4rem); line-height: 0.98; }
      p { margin: 0; color: #aab8ce; font-size: 1.08rem; line-height: 1.4; }
      .actions { position: sticky; top: 0; z-index: 2; display: grid; gap: 10px; padding: 12px 0; background: linear-gradient(180deg, #070911 70%, rgba(7, 9, 17, 0)); }
      button, a {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-height: 64px;
        width: 100%;
        border: 0;
        border-radius: 8px;
        padding: 16px 18px;
        color: #031014;
        background: linear-gradient(135deg, #38e8ff, #6dffb3);
        font: inherit;
        font-size: 1.12rem;
        font-weight: 900;
        text-decoration: none;
      }
      button.secondary {
        color: #f7fbff;
        border: 1px solid rgba(255, 255, 255, 0.18);
        background: rgba(255, 255, 255, 0.08);
      }
      img {
        display: block;
        width: 100%;
        height: auto;
        margin-top: 10px;
        border: 1px solid rgba(158, 184, 220, 0.22);
        border-radius: 8px;
        background: rgba(255, 255, 255, 0.05);
        box-shadow: 0 24px 80px rgba(0, 0, 0, 0.42);
      }
      small { display: block; margin: 12px 0 0; color: #aab8ce; overflow-wrap: anywhere; }
    </style>
  </head>
  <body>
    <main>
      <header>
        <div class="brand">SKA Tech Hub • Cabine IA</div>
        <h1>Sua foto esta pronta!</h1>
        <p>Toque em baixar para salvar no celular. Se o download nao iniciar, use compartilhar.</p>
      </header>
      <div class="actions">
        <a href="${downloadUrl}" download="ska-tech-hub-foto.png">Baixar imagem</a>
        <button class="secondary" id="shareButton" type="button">Compartilhar imagem</button>
      </div>
      <img src="${imageUrl}" alt="Foto final gerada pela Cabine IA" />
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
            await navigator.share({ files: [file], title: "Foto SKA Tech Hub", text: "Minha foto da Cabine IA." });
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
