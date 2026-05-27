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
  const apiBaseUrl = getApiBaseUrl();
  let response: Response;

  try {
    response = await fetch(`${apiBaseUrl}/api/generate-ai-photo`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        imageDataUrl: dataUrl,
        style,
        customPrompt,
      }),
    });
  } catch (error) {
    console.warn("Falha ao conectar ao backend de IA.", error);
    throw new Error(
      `Erro de rede: backend inacessivel em ${apiBaseUrl}. Verifique se o servidor esta rodando e se VITE_API_URL aponta para o backend correto.`,
    );
  }

  const data = (await response.json().catch(() => ({}))) as GenerateAiPhotoResponse;
  const imageSource = normalizeGeneratedImageSource(data);

  if (!response.ok || !data.success || !imageSource) {
    throw new Error(formatBackendError(data));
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

function formatBackendError(data: GenerateAiPhotoResponse): string {
  switch (data.errorKind) {
    case "missing_api_key":
      return data.error ?? "Chave Gemini ausente. Verifique GEMINI_API_KEY no .env do backend e reinicie o servidor.";
    case "invalid_api_key":
      return data.error ?? "Chave Gemini invalida. Gere uma nova chave no Google AI Studio.";
    case "model_error":
      return data.error ?? "Modelo Gemini indisponivel ou incompativel com geracao de imagem.";
    case "quota_error":
      return data.error ?? "Limite ou quota do Gemini excedido.";
    case "network_error":
      return data.error ?? "Erro de rede ao chamar o Gemini.";
    case "empty_image_response":
      return data.error ?? "O Gemini respondeu, mas nao retornou uma imagem.";
    default:
      return data.error ? `Erro da IA/backend: ${data.error}` : "Erro da IA/backend: resposta invalida.";
  }
}

function getApiBaseUrl(): string {
  const configuredUrl = import.meta.env.VITE_API_URL?.trim();
  if (configuredUrl) return configuredUrl.replace(/\/$/, "");

  return window.location.origin;
}
