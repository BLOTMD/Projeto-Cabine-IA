import { blobToDataUrl, imageSourceToBlob } from "./imageStore";

type UploadPhotoResponse = {
  url?: string;
  error?: string;
};

export async function uploadFinalPhoto(imageSource: string): Promise<string> {
  const imageDataUrl = await imageSourceToDataUrl(imageSource);
  const uploadEndpoint = getUploadEndpoint();
  let response: Response;

  try {
    response = await fetch(uploadEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageDataUrl }),
    });
  } catch (error) {
    console.warn("Falha ao enviar imagem final para o backend.", error);
    throw new Error(
      `Backend inacessivel para salvar o QR Code em ${uploadEndpoint}. Verifique VITE_API_URL e o Cloudflare Tunnel do backend.`,
    );
  }

  const data = (await response.json().catch(() => ({}))) as UploadPhotoResponse;

  if (!response.ok || !data.url) {
    throw new Error(data.error ? `Erro ao salvar imagem para QR Code: ${data.error}` : "Erro ao salvar imagem para QR Code.");
  }

  return data.url;
}

async function imageSourceToDataUrl(source: string): Promise<string> {
  if (source.startsWith("data:")) return source;

  const blob = await imageSourceToBlob(source);
  return blobToDataUrl(blob);
}

function getUploadEndpoint(): string {
  const configuredUrl = import.meta.env.VITE_API_URL?.trim();
  if (configuredUrl) return `${configuredUrl.replace(/\/$/, "")}/api/photos`;

  throw new Error("Configure VITE_API_URL com a URL publica do backend.");
}
