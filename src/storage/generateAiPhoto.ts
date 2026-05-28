import { incrementDevUsageCounter } from "../devUsageCounter";
import {
  ApiClientError,
  buildApiUrl,
  createApiConnectionError,
} from "../config/api";

type GenerateAiPhotoResponse = {
  success?: boolean;
  imageUrl?: string;
  imageDataUrl?: string;
  url?: string;
  base64?: string;
  imageBase64?: string;
  aiGenerated?: boolean;
  warning?: string;
  errorKind?: string;
  error?: string;
};

type GenerateAiPhotoResult = {
  imageUrl: string;
  aiGenerated: boolean;
  warning?: string;
};

export async function generateAiPhoto(
  dataUrl: string,
  style: string,
  customPrompt?: string,
): Promise<GenerateAiPhotoResult> {
  const endpoint = buildApiUrl("/api/generate-ai-photo");
  let response: Response;

  incrementDevUsageCounter("chamadasApi");

  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        imageDataUrl: dataUrl,
        style,
        customPrompt,
      }),
    });
  } catch (error) {
    incrementDevUsageCounter("errosApi");
    const apiError = createApiConnectionError("gerar imagem com IA", endpoint, error);
    console.warn("Falha ao conectar ao backend de IA.", apiError.technicalMessage);
    throw apiError;
  }

  const data = (await response.json().catch(() => ({}))) as GenerateAiPhotoResponse;
  const imageSource = normalizeGeneratedImageSource(data);

  if (!response.ok || !data.success || !imageSource) {
    incrementDevUsageCounter("errosApi");
    const apiError = formatBackendError(data, response.status, endpoint);
    console.warn("Backend de IA retornou erro.", apiError.technicalMessage);
    throw apiError;
  }

  if (data.aiGenerated !== false) {
    incrementDevUsageCounter("imagensGeradasComSucesso");
  }

  return {
    imageUrl: imageSource,
    aiGenerated: data.aiGenerated !== false,
    warning: data.warning,
  };
}

function normalizeGeneratedImageSource(data: GenerateAiPhotoResponse): string | undefined {
  const directSource = data.imageUrl ?? data.imageDataUrl ?? data.url;
  if (directSource?.trim()) return directSource.trim();

  const rawBase64 = data.imageBase64 ?? data.base64;
  if (!rawBase64?.trim()) return undefined;

  const trimmedBase64 = rawBase64.trim();
  return trimmedBase64.startsWith("data:")
    ? trimmedBase64
    : `data:image/png;base64,${trimmedBase64}`;
}

function formatBackendError(data: GenerateAiPhotoResponse, status: number, endpoint: string): ApiClientError {
  const backendMessage = data.error?.trim() || "Resposta invalida do backend.";
  const technicalMessage = `POST ${endpoint} respondeu HTTP ${status}. errorKind=${data.errorKind ?? "none"}. error=${backendMessage}`;

  switch (data.errorKind) {
    case "missing_api_key":
    case "invalid_api_key":
      return new ApiClientError(
        "ai_error",
        "A IA nao esta configurada corretamente no servidor.",
        technicalMessage,
      );
    case "model_error":
    case "quota_error":
    case "empty_image_response":
      return new ApiClientError(
        "ai_error",
        "A IA nao conseguiu gerar a imagem agora.",
        technicalMessage,
      );
    case "network_error":
      return new ApiClientError(
        "ai_error",
        "O servidor nao conseguiu se comunicar com a IA agora.",
        technicalMessage,
      );
    default:
      return new ApiClientError(
        "backend_error",
        "O servidor nao conseguiu gerar a imagem agora.",
        technicalMessage,
      );
  }
}
