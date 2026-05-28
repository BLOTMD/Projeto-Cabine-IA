export type ApiErrorKind =
  | "invalid_config"
  | "mixed_content"
  | "network_error"
  | "backend_error"
  | "ai_error"
  | "qr_error";

type ApiConfig = {
  baseUrl: string;
  source: "VITE_API_URL" | "current_origin";
  warnings: string[];
};

export class ApiClientError extends Error {
  readonly kind: ApiErrorKind;
  readonly userMessage: string;
  readonly technicalMessage: string;

  constructor(kind: ApiErrorKind, userMessage: string, technicalMessage: string) {
    super(userMessage);
    this.name = "ApiClientError";
    this.kind = kind;
    this.userMessage = userMessage;
    this.technicalMessage = technicalMessage;
  }
}

let cachedConfig: ApiConfig | undefined;
let didLogApiConfig = false;

export function logApiConfiguration(): void {
  if (didLogApiConfig) return;
  didLogApiConfig = true;

  try {
    const config = getApiConfig();
    console.log(`API configurada em: ${config.baseUrl}`);
    config.warnings.forEach((warning) => console.warn(warning));
  } catch (error) {
    console.error("Falha na configuracao da API.", getTechnicalErrorMessage(error));
  }
}

export function getApiBaseUrl(): string {
  return getApiConfig().baseUrl;
}

export function buildApiUrl(path: string): string {
  const baseUrl = getApiBaseUrl();
  const cleanPath = path.trim().replace(/^\/+/, "");
  return `${baseUrl}/${cleanPath}`;
}

export function createApiConnectionError(action: string, endpoint: string, error: unknown): ApiClientError {
  if (error instanceof ApiClientError) return error;

  const technicalMessage = [
    `Falha ao ${action} em ${endpoint}.`,
    "Possiveis causas: backend offline, VITE_API_URL incorreto, CORS bloqueado, tunnel Cloudflare errado ou mixed content HTTP/HTTPS.",
    `Erro original: ${getTechnicalErrorMessage(error)}`,
  ].join(" ");

  return new ApiClientError(
    "network_error",
    "Nao foi possivel conectar ao servidor. Verifique se o backend esta aberto.",
    technicalMessage,
  );
}

export function getUserFacingErrorMessage(error: unknown, fallbackMessage: string): string {
  return error instanceof ApiClientError ? error.userMessage : fallbackMessage;
}

export function getTechnicalErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) return error.technicalMessage;
  if (error instanceof Error) return error.stack || error.message;
  return String(error);
}

export function isLoopbackHost(hostname: string): boolean {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
}

export function isPrivateNetworkHost(hostname: string): boolean {
  if (isLoopbackHost(hostname)) return true;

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

function getApiConfig(): ApiConfig {
  if (cachedConfig) return cachedConfig;

  const configuredUrl = import.meta.env.VITE_API_URL?.trim();
  const source = configuredUrl ? "VITE_API_URL" : "current_origin";
  const rawBaseUrl = configuredUrl || window.location.origin;

  const parsedUrl = parseApiBaseUrl(rawBaseUrl, source);
  const warnings = validateApiUrl(parsedUrl, source);

  cachedConfig = {
    baseUrl: parsedUrl.toString().replace(/\/$/, ""),
    source,
    warnings,
  };

  return cachedConfig;
}

function parseApiBaseUrl(value: string, source: ApiConfig["source"]): URL {
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      throw new Error(`Protocolo nao suportado: ${url.protocol}`);
    }

    return url;
  } catch (error) {
    throw new ApiClientError(
      "invalid_config",
      "Configuracao do servidor de IA invalida. Verifique VITE_API_URL.",
      `${source} invalido: "${value}". ${getTechnicalErrorMessage(error)}`,
    );
  }
}

function validateApiUrl(url: URL, source: ApiConfig["source"]): string[] {
  const warnings: string[] = [];
  const frontendUrl = new URL(window.location.href);

  if (frontendUrl.protocol === "https:" && url.protocol === "http:" && !isLoopbackHost(url.hostname)) {
    throw new ApiClientError(
      "mixed_content",
      "Configuracao do servidor de IA invalida. Use uma URL HTTPS do backend.",
      `Frontend HTTPS (${frontendUrl.origin}) nao deve chamar backend HTTP (${url.origin}). Configure VITE_API_URL com o tunnel HTTPS do backend.`,
    );
  }

  if (source === "current_origin") {
    warnings.push("VITE_API_URL nao definido; usando a origem atual do frontend para chamadas da API.");
  }

  if (!isLoopbackHost(frontendUrl.hostname) && isLoopbackHost(url.hostname)) {
    warnings.push("A API aponta para localhost. Em outro dispositivo, configure VITE_API_URL com o IP da maquina ou com o tunnel HTTPS do backend.");
  }

  if (frontendUrl.protocol === "https:" && isPrivateNetworkHost(url.hostname) && !isLoopbackHost(url.hostname)) {
    warnings.push("A API aponta para IP de rede local enquanto o frontend esta em HTTPS. Para acesso fora da rede, use a URL HTTPS publica do backend.");
  }

  return warnings;
}
