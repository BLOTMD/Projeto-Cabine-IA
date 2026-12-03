export type OpenAIServiceFailureKind =
  | "missing_api_key"
  | "invalid_api_key"
  | "model_error"
  | "quota_error"
  | "network_error"
  | "empty_image_response"
  | "unknown_error";

export class OpenAIServiceError extends Error {
  readonly kind: OpenAIServiceFailureKind;
  readonly status?: number;

  constructor(kind: OpenAIServiceFailureKind, message: string, status?: number) {
    super(message);
    this.name = "OpenAIServiceError";
    this.kind = kind;
    this.status = status;
  }
}

export function getOpenAIApiKey(): string {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) throw new OpenAIServiceError("missing_api_key", "OPENAI_API_KEY nao configurada no backend.");
  if (isPlaceholder(key) || !key.startsWith("sk-")) {
    throw new OpenAIServiceError("invalid_api_key", "OPENAI_API_KEY parece invalida ou e um placeholder.");
  }
  return key;
}

export function getOpenAIImageModel(): string {
  return process.env.OPENAI_IMAGE_MODEL?.trim() || "gpt-image-2";
}

export function getOpenAITextModel(): string {
  return process.env.OPENAI_TEXT_MODEL?.trim() || "gpt-4.1-mini";
}

export function getOpenAIApiKeyDiagnostics() {
  const key = process.env.OPENAI_API_KEY?.trim() ?? "";
  return { configured: Boolean(key), looksValid: key.startsWith("sk-") && !isPlaceholder(key) };
}

export function formatOpenAIDiagnosticsForLog(): string {
  const diagnostics = getOpenAIApiKeyDiagnostics();
  return `OpenAI key: configured=${diagnostics.configured} looksValid=${diagnostics.looksValid}`;
}

export async function parseOpenAIErrorResponse(response: Response): Promise<OpenAIServiceError> {
  const payload = await response.text().catch(() => "");
  let message = payload || response.statusText || "Erro retornado pela OpenAI.";
  try {
    const parsed = JSON.parse(payload) as { error?: { message?: string; code?: string; type?: string } };
    message = parsed.error?.message || message;
  } catch { /* Preserve provider response text. */ }

  const lower = message.toLowerCase();
  if (response.status === 401 || response.status === 403) {
    return new OpenAIServiceError("invalid_api_key", "A OpenAI recusou a chave. Verifique se ela esta correta e ativa.", response.status);
  }
  if (response.status === 429 || lower.includes("quota") || lower.includes("billing")) {
    return new OpenAIServiceError("quota_error", "Limite, credito ou quota da OpenAI excedido. Verifique billing e limites do projeto.", response.status);
  }
  if (response.status === 404 || lower.includes("model")) {
    return new OpenAIServiceError("model_error", `Modelo OpenAI indisponivel: ${message}`, response.status);
  }
  if (response.status >= 500) {
    return new OpenAIServiceError("network_error", "Servico da OpenAI indisponivel no momento.", response.status);
  }
  return new OpenAIServiceError("unknown_error", message, response.status);
}

export function classifyOpenAIError(error: unknown): OpenAIServiceError {
  if (error instanceof OpenAIServiceError) return error;
  if (error instanceof Error && (error.name === "AbortError" || error.name === "TimeoutError" || /timed?\s*out|timeout|aborted/i.test(error.message))) {
    return new OpenAIServiceError("network_error", "A solicitacao de imagem foi interrompida antes de terminar.");
  }
  if (error instanceof TypeError) return new OpenAIServiceError("network_error", "Falha de rede ao conectar com a OpenAI.");
  return new OpenAIServiceError("unknown_error", error instanceof Error ? error.message : String(error));
}

function isPlaceholder(key: string): boolean {
  const value = key.toLowerCase();
  return value.includes("sua_chave") || value.includes("your_api_key") || value.includes("placeholder") || value.includes("api_key_aqui");
}
