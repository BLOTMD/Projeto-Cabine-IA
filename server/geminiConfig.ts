export type GeminiFailureKind =
  | "missing_api_key"
  | "invalid_api_key"
  | "model_error"
  | "quota_error"
  | "network_error"
  | "empty_image_response"
  | "unknown_error";

export class GeminiServiceError extends Error {
  readonly kind: GeminiFailureKind;
  readonly status?: number;
  readonly providerStatus?: string;

  constructor(kind: GeminiFailureKind, message: string, options: { status?: number; providerStatus?: string } = {}) {
    super(message);
    this.name = "GeminiServiceError";
    this.kind = kind;
    this.status = options.status;
    this.providerStatus = options.providerStatus;
  }
}

type GeminiApiKeyDiagnostics = {
  exists: boolean;
  startsWithAIza: boolean;
  length: number;
  first4: string;
  source: "GEMINI_API_KEY" | "missing";
};

export function getGeminiApiKey(): string {
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    if (process.env.VITE_GEMINI_API_KEY?.trim()) {
      throw new GeminiServiceError(
        "missing_api_key",
        "GEMINI_API_KEY nao encontrada no backend. VITE_GEMINI_API_KEY foi ignorada porque chaves VITE ficam expostas no navegador.",
      );
    }

    throw new GeminiServiceError(
      "missing_api_key",
      "GEMINI_API_KEY nao encontrada. Verifique o .env do backend e reinicie o servidor.",
    );
  }

  if (isPlaceholderApiKey(apiKey)) {
    throw new GeminiServiceError(
      "invalid_api_key",
      "GEMINI_API_KEY parece ser placeholder. Troque por uma chave real do Google AI Studio.",
    );
  }

  if (!apiKey.startsWith("AIza")) {
    throw new GeminiServiceError(
      "invalid_api_key",
      "A chave Gemini parece invalida. Ela normalmente comeca com AIza.",
    );
  }

  return apiKey;
}

export function getGeminiApiKeyDiagnostics(): GeminiApiKeyDiagnostics {
  const apiKey = process.env.GEMINI_API_KEY?.trim() ?? "";

  return {
    exists: apiKey.length > 0,
    startsWithAIza: apiKey.startsWith("AIza"),
    length: apiKey.length,
    first4: apiKey.slice(0, 4),
    source: apiKey ? "GEMINI_API_KEY" : "missing",
  };
}

export function formatGeminiDiagnosticsForLog(): string {
  const diagnostics = getGeminiApiKeyDiagnostics();
  return `Gemini key: exists=${diagnostics.exists} startsWithAIza=${diagnostics.startsWithAIza} length=${diagnostics.length} first4=${diagnostics.first4 || "none"}`;
}

export function getGeminiImageModel(): string {
  return process.env.GEMINI_IMAGE_MODEL?.trim() || "gemini-2.5-flash-image";
}

export function getGeminiTextModel(): string {
  return process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
}

export function classifyGeminiError(error: unknown): GeminiServiceError {
  if (error instanceof GeminiServiceError) return error;

  if (error instanceof TypeError) {
    return new GeminiServiceError("network_error", "Erro de rede ao chamar o Gemini. Verifique conexao, DNS ou bloqueios de firewall.");
  }

  const message = error instanceof Error ? error.message : String(error);
  return new GeminiServiceError("unknown_error", message || "Erro desconhecido ao chamar o Gemini.");
}

export async function parseGeminiErrorResponse(response: Response): Promise<GeminiServiceError> {
  const payload = await response.text().catch(() => "");
  let providerMessage = payload || response.statusText || "Erro retornado pelo Gemini.";
  let providerStatus: string | undefined;

  try {
    const parsed = JSON.parse(payload) as { error?: { message?: string; status?: string } };
    providerMessage = parsed.error?.message || providerMessage;
    providerStatus = parsed.error?.status;
  } catch {
    // Keep raw providerMessage.
  }

  const lowerMessage = providerMessage.toLowerCase();
  const lowerStatus = providerStatus?.toLowerCase() ?? "";

  if (
    response.status === 400 &&
    (lowerMessage.includes("api key not valid") || lowerStatus.includes("invalid_argument"))
  ) {
    return new GeminiServiceError("invalid_api_key", "A chave Gemini foi recusada pelo Google. Gere uma nova chave no Google AI Studio.", {
      status: response.status,
      providerStatus,
    });
  }

  if (response.status === 401 || response.status === 403 || lowerMessage.includes("api key")) {
    return new GeminiServiceError("invalid_api_key", "A chave Gemini nao foi autorizada pelo Google. Verifique se ela esta ativa e correta.", {
      status: response.status,
      providerStatus,
    });
  }

  if (response.status === 429 || lowerMessage.includes("quota") || lowerMessage.includes("rate limit")) {
    return new GeminiServiceError("quota_error", "Limite ou quota do Gemini excedido. Verifique billing, cota e limites do projeto Google.", {
      status: response.status,
      providerStatus,
    });
  }

  if (
    response.status === 404 ||
    lowerMessage.includes("model") ||
    lowerMessage.includes("not found") ||
    lowerMessage.includes("not supported")
  ) {
    return new GeminiServiceError("model_error", `Erro de modelo Gemini: ${providerMessage}`, {
      status: response.status,
      providerStatus,
    });
  }

  if (response.status >= 500) {
    return new GeminiServiceError("network_error", `Servico Gemini indisponivel ou instavel: ${providerMessage}`, {
      status: response.status,
      providerStatus,
    });
  }

  return new GeminiServiceError("unknown_error", providerMessage, {
    status: response.status,
    providerStatus,
  });
}

function isPlaceholderApiKey(apiKey: string): boolean {
  const normalized = apiKey.toLowerCase();
  return (
    normalized.includes("sua_chave") ||
    normalized.includes("your_api_key") ||
    normalized.includes("placeholder") ||
    normalized.includes("api_key_aqui")
  );
}
