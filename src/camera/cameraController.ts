import { drawVisibleVideoFrame } from "../canvas/drawImageFit";
import type { CapturedPhoto } from "../types";

const PREFERRED_CAMERA_DEVICE_ID_KEY = "preferredCameraDeviceId";

export type CameraDiagnostics = {
  isSecureContext: boolean;
  protocol: string;
  hostname: string;
  hasMediaDevices: boolean;
  hasGetUserMedia: boolean;
  hasActiveStream: boolean;
  isStartingCamera: boolean;
  preferredDeviceId?: string;
  lastError?: string;
};

export type CameraDeviceOption = {
  deviceId: string;
  label: string;
  isSelected: boolean;
};

let cameraStream: MediaStream | undefined;
let selectedDeviceId = getPreferredCameraDeviceId();
let isStartingCamera = false;
let startCameraPromise: Promise<MediaStream> | undefined;
let cameraError: string | undefined;

export async function startCameraStream(): Promise<MediaStream> {
  assertCameraEnvironment();
  clearInactiveCameraStream();

  if (isStreamActive(cameraStream)) return cameraStream;
  if (isStartingCamera && startCameraPromise) return startCameraPromise;

  isStartingCamera = true;
  cameraError = undefined;
  startCameraPromise = startCameraInternal().finally(() => {
    isStartingCamera = false;
    startCameraPromise = undefined;
  });

  return startCameraPromise;
}

export async function tryAutoStartCamera(): Promise<MediaStream | undefined> {
  assertCameraEnvironment();
  cameraError = undefined;

  const permissionState = await getCameraPermissionState();
  if (permissionState === "denied") {
    cameraError = "Permissão da câmera negada. Libere o acesso no navegador.";
    throw new Error(cameraError);
  }

  if (permissionState && permissionState !== "granted") return undefined;
  if (!permissionState && !selectedDeviceId) return undefined;

  try {
    return await startCameraStream();
  } catch (error) {
    cameraError = error instanceof Error ? error.message : "Não foi possível iniciar a câmera.";
    return undefined;
  }
}

export function reuseCameraStream(): MediaStream | undefined {
  clearInactiveCameraStream();
  return isStreamActive(cameraStream) ? cameraStream : undefined;
}

export function isCameraActive(): boolean {
  return Boolean(reuseCameraStream());
}

export function getSelectedCameraDeviceId(): string | undefined {
  return selectedDeviceId;
}

export async function listCameraDevices(): Promise<CameraDeviceOption[]> {
  const devices = await enumerateVideoInputDevices();
  const activeDeviceId = cameraStream ? getStreamDeviceId(cameraStream) : undefined;
  const currentDeviceId = selectedDeviceId ?? activeDeviceId;

  return devices.map((device, index) => ({
    deviceId: device.deviceId,
    label: device.label || `Câmera ${index + 1}`,
    isSelected: Boolean(currentDeviceId && device.deviceId === currentDeviceId),
  }));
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
  const captureHeight = Math.round(video.videoHeight);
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
  const streamToStop = stream ?? cameraStream;
  streamToStop?.getTracks().forEach((track) => track.stop());
  if (!stream || stream === cameraStream) cameraStream = undefined;
}

export function stopCamera(): void {
  stopCameraStream(cameraStream);
}

export async function switchCameraDevice(deviceId: string): Promise<MediaStream> {
  const nextDeviceId = deviceId.trim();
  if (!nextDeviceId) throw new Error("Escolha uma câmera disponível.");
  if (nextDeviceId === selectedDeviceId && isStreamActive(cameraStream)) return cameraStream;

  selectedDeviceId = nextDeviceId;
  savePreferredCameraDeviceId(nextDeviceId);
  stopCamera();
  return startCameraStream();
}

export function getCameraDiagnostics(lastError?: string): CameraDiagnostics {
  const hostname = window.location.hostname;
  return {
    isSecureContext: window.isSecureContext,
    protocol: window.location.protocol,
    hostname,
    hasMediaDevices: Boolean(navigator.mediaDevices),
    hasGetUserMedia: Boolean(navigator.mediaDevices?.getUserMedia),
    hasActiveStream: isCameraActive(),
    isStartingCamera,
    preferredDeviceId: selectedDeviceId,
    lastError: lastError ?? cameraError,
  };
}

window.addEventListener("beforeunload", () => {
  stopCamera();
});

async function startCameraInternal(): Promise<MediaStream> {
  try {
    await assertPreferredDeviceExists();
    const stream = await navigator.mediaDevices.getUserMedia(buildCameraConstraints(selectedDeviceId));
    rememberCameraStream(stream);
    selectedDeviceId = getStreamDeviceId(stream) ?? selectedDeviceId;
    if (selectedDeviceId) savePreferredCameraDeviceId(selectedDeviceId);
    return stream;
  } catch (error) {
    const accessError = createCameraAccessError(error);
    cameraError = accessError.message;

    if (selectedDeviceId && isMissingOrUnavailableDevice(error)) {
      clearPreferredCameraDeviceId();
      selectedDeviceId = undefined;
    }

    throw accessError;
  }
}

function buildCameraConstraints(deviceId?: string): MediaStreamConstraints {
  return {
    video: deviceId
      ? {
          deviceId: { exact: deviceId },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        }
      : {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
    audio: false,
  };
}

function isStreamActive(stream?: MediaStream): stream is MediaStream {
  return Boolean(stream?.active && stream.getVideoTracks().some((track) => track.readyState === "live"));
}

function clearInactiveCameraStream(): void {
  if (cameraStream && !isStreamActive(cameraStream)) {
    cameraStream = undefined;
  }
}

function rememberCameraStream(stream: MediaStream): void {
  cameraStream = stream;

  stream.getVideoTracks().forEach((track) => {
    track.addEventListener(
      "ended",
      () => {
        if (cameraStream === stream) {
          cameraStream = undefined;
          cameraError = "A câmera foi encerrada. Ative novamente para continuar.";
        }
      },
      { once: true },
    );
  });
}

function getStreamDeviceId(stream: MediaStream): string | undefined {
  return stream.getVideoTracks()[0]?.getSettings().deviceId;
}

async function getCameraPermissionState(): Promise<PermissionState | undefined> {
  if (!navigator.permissions?.query) return undefined;

  try {
    const status = await navigator.permissions.query({ name: "camera" as PermissionName });
    return status.state;
  } catch {
    return undefined;
  }
}

function getPreferredCameraDeviceId(): string | undefined {
  try {
    return localStorage.getItem(PREFERRED_CAMERA_DEVICE_ID_KEY) || undefined;
  } catch {
    return undefined;
  }
}

function savePreferredCameraDeviceId(deviceId: string): void {
  try {
    localStorage.setItem(PREFERRED_CAMERA_DEVICE_ID_KEY, deviceId);
  } catch {
    // localStorage can be unavailable in restricted browser contexts.
  }
}

function clearPreferredCameraDeviceId(): void {
  try {
    localStorage.removeItem(PREFERRED_CAMERA_DEVICE_ID_KEY);
  } catch {
    // localStorage can be unavailable in restricted browser contexts.
  }
}

async function enumerateVideoInputDevices(): Promise<MediaDeviceInfo[]> {
  assertCameraEnvironment();

  if (!navigator.mediaDevices.enumerateDevices) return [];

  const devices = await navigator.mediaDevices.enumerateDevices();
  return devices.filter((device) => device.kind === "videoinput");
}

async function assertPreferredDeviceExists(): Promise<void> {
  if (!selectedDeviceId) return;

  const devices = await enumerateVideoInputDevices().catch(() => []);
  if (!devices.length) return;

  const hasDeviceIds = devices.some((device) => Boolean(device.deviceId));
  const selectedDeviceExists = devices.some((device) => device.deviceId === selectedDeviceId);

  if (hasDeviceIds && !selectedDeviceExists) {
    clearPreferredCameraDeviceId();
    selectedDeviceId = undefined;
    throw new Error("A câmera selecionada não está disponível. Escolha outro dispositivo.");
  }
}

function assertCameraEnvironment(): void {
  const diagnostics = getCameraDiagnostics();
  const isLocalhost = diagnostics.hostname === "localhost" || diagnostics.hostname === "127.0.0.1";

  if (!diagnostics.isSecureContext && !isLocalhost) {
    throw new Error("A câmera só funciona em HTTPS. Acesse por um link https:// ou por localhost.");
  }

  if (!diagnostics.hasMediaDevices || !diagnostics.hasGetUserMedia) {
    throw new Error("Este navegador não disponibiliza acesso à câmera neste contexto.");
  }
}

function createCameraAccessError(error: unknown): Error {
  if (!(error instanceof DOMException)) {
    return error instanceof Error ? error : new Error("Nao foi possivel iniciar a camera.");
  }

  switch (error.name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
      return new Error("Permissão da câmera negada. Libere o acesso no navegador.");
    case "NotFoundError":
    case "DevicesNotFoundError":
      return new Error("Nenhuma câmera foi encontrada neste dispositivo.");
    case "NotReadableError":
    case "TrackStartError":
      return new Error("A câmera está sendo usada por outro aplicativo.");
    case "OverconstrainedError":
    case "ConstraintNotSatisfiedError":
      return new Error("A câmera selecionada não está disponível. Escolha outro dispositivo.");
    default:
      return new Error("Não foi possível iniciar a câmera.");
  }
}

function isMissingOrUnavailableDevice(error: unknown): boolean {
  return (
    error instanceof DOMException &&
    ["NotFoundError", "DevicesNotFoundError", "OverconstrainedError", "ConstraintNotSatisfiedError"].includes(error.name)
  );
}
