import { blobToDataUrl, imageSourceToBlob } from "./imageStore";
import { ApiClientError, buildApiUrl, createApiConnectionError } from "../config/api";
import type { PhotoHistoryItem } from "../types";

type UploadPhotoResponse = Partial<PhotoHistoryItem> & {
  url?: string;
  imageUrl?: string;
  viewUrl?: string;
  error?: string;
};

export async function uploadFinalPhoto(imageSource: string): Promise<string> {
  const imageDataUrl = await imageSourceToDataUrl(imageSource);
  const uploadEndpoint = buildApiUrl("/api/photos");
  let response: Response;

  try {
    response = await fetch(uploadEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageDataUrl }),
    });
  } catch (error) {
    const apiError = createApiConnectionError("salvar imagem para QR Code", uploadEndpoint, error);
    console.warn("Falha ao enviar imagem final para o backend.", apiError.technicalMessage);
    throw apiError;
  }

  const data = (await response.json().catch(() => ({}))) as UploadPhotoResponse;

  const qrUrl = data.viewUrl ?? data.url;

  if (!response.ok || !qrUrl) {
    const technicalMessage = `POST ${uploadEndpoint} respondeu HTTP ${response.status}. error=${data.error ?? "Resposta sem URL publica."}`;
    throw new ApiClientError(
      "qr_error",
      "Nao foi possivel preparar o QR Code. Verifique se o backend esta aberto.",
      technicalMessage,
    );
  }

  window.dispatchEvent(new CustomEvent<UploadPhotoResponse>("fotos-de-ia:history-updated", { detail: data }));
  return qrUrl;
}

async function imageSourceToDataUrl(source: string): Promise<string> {
  if (source.startsWith("data:")) return source;

  const blob = await imageSourceToBlob(source);
  return blobToDataUrl(blob);
}
