type GenerateAiPhotoResponse = {
  success?: boolean;
  imageUrl?: string;
  error?: string;
};

export async function generateAiPhoto(dataUrl: string, style: string): Promise<string> {
  const apiBaseUrl = getApiBaseUrl();
  let response: Response;

  try {
    response = await fetch(`${apiBaseUrl}/api/generate-ai-photo`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        imageDataUrl: dataUrl,
        style,
      }),
    });
  } catch (error) {
    console.warn("Falha ao conectar ao backend de IA.", error);
    throw new Error(
      `Backend inacessivel em ${apiBaseUrl}. Verifique se o Cloudflare Tunnel tambem aponta para o backend e se VITE_API_URL usa HTTPS publico.`,
    );
  }

  const data = (await response.json().catch(() => ({}))) as GenerateAiPhotoResponse;

  if (!response.ok || !data.success || !data.imageUrl) {
    throw new Error(data.error ? `Erro da IA/backend: ${data.error}` : "Erro da IA/backend: resposta invalida.");
  }

  return data.imageUrl;
}

function getApiBaseUrl(): string {
  const configuredUrl = import.meta.env.VITE_API_URL?.trim();
  if (configuredUrl) return configuredUrl.replace(/\/$/, "");

  throw new Error("Configure VITE_API_URL com a URL publica do backend.");
}
