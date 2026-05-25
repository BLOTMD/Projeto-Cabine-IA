import { stopMediaStream } from "../cleanup";
import { drawVisibleVideoFrame } from "../canvas/drawImageFit";
import type { CapturedPhoto } from "../types";

export type CameraDiagnostics = {
  isSecureContext: boolean;
  protocol: string;
  hostname: string;
  hasMediaDevices: boolean;
  hasGetUserMedia: boolean;
  lastError?: string;
};

export async function startCameraStream(): Promise<MediaStream> {
  assertCameraEnvironment();

  try {
    return await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: "user",
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: false,
    });
  } catch (error) {
    throw createCameraAccessError(error);
  }
}

export function captureVideoFrame(video: HTMLVideoElement, previewFrame: HTMLElement): CapturedPhoto {
  if (!video.videoWidth || !video.videoHeight) {
    throw new Error("A camera ainda esta carregando. Aguarde um instante.");
  }

  const frameRect = previewFrame.getBoundingClientRect();
  if (!frameRect.width || !frameRect.height) {
    throw new Error("Nao foi possivel medir o enquadramento da camera.");
  }

  const captureWidth = Math.round(video.videoWidth);
  const captureHeight = Math.round(captureWidth * (frameRect.height / frameRect.width));
  const canvas = document.createElement("canvas");
  canvas.width = captureWidth;
  canvas.height = captureHeight;

  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Nao foi possivel capturar a foto neste navegador.");
  }

  drawVisibleVideoFrame(context, video, frameRect, true);

  return {
    dataUrl: canvas.toDataURL("image/png"),
    createdAt: Date.now(),
  };
}

export function stopCameraStream(stream?: MediaStream | null): void {
  stopMediaStream(stream);
}

export function getCameraDiagnostics(lastError?: string): CameraDiagnostics {
  const hostname = window.location.hostname;
  return {
    isSecureContext: window.isSecureContext,
    protocol: window.location.protocol,
    hostname,
    hasMediaDevices: Boolean(navigator.mediaDevices),
    hasGetUserMedia: Boolean(navigator.mediaDevices?.getUserMedia),
    lastError,
  };
}

function assertCameraEnvironment(): void {
  const diagnostics = getCameraDiagnostics();
  const isLocalhost = diagnostics.hostname === "localhost" || diagnostics.hostname === "127.0.0.1";

  if (!diagnostics.isSecureContext && !isLocalhost) {
    throw new Error(
      "A câmera só funciona em HTTPS. Acesse por um link https://, Vercel, Netlify, Cloudflare Tunnel ou servidor com SSL.",
    );
  }

  if (!diagnostics.hasMediaDevices || !diagnostics.hasGetUserMedia) {
    throw new Error(
      "Este navegador não disponibiliza acesso à câmera neste contexto. Verifique se está em HTTPS e use Chrome, Safari ou Edge atualizado.",
    );
  }
}

function createCameraAccessError(error: unknown): Error {
  if (!(error instanceof DOMException)) {
    return error instanceof Error
      ? error
      : new Error("Nao foi possivel abrir a camera. Verifique o dispositivo e tente novamente.");
  }

  switch (error.name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
      return new Error("Permissão da câmera foi bloqueada. Libere a câmera nas configurações do navegador.");
    case "NotFoundError":
    case "DevicesNotFoundError":
      return new Error("Nenhuma câmera foi encontrada neste dispositivo.");
    case "NotReadableError":
    case "TrackStartError":
      return new Error("A câmera está sendo usada por outro aplicativo.");
    case "OverconstrainedError":
    case "ConstraintNotSatisfiedError":
      return new Error("A configuração solicitada não é compatível com esta câmera.");
    case "SecurityError":
      return new Error("O site precisa estar em HTTPS para usar a câmera.");
    default:
      return new Error("Não foi possível abrir a câmera. Verifique as permissões do navegador e tente novamente.");
  }
}
