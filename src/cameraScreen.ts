import { renderBrandHeader } from "./brandHeader";
import {
  captureVideoFrame,
  getCameraDiagnostics,
  getSelectedCameraDeviceId,
  listCameraDevices,
  reuseCameraStream,
  startCameraStream,
  switchCameraDevice,
  tryAutoStartCamera,
} from "./camera/cameraController";
import type { CapturedPhoto } from "./types";

type CameraScreenCallbacks = {
  onBack: () => void;
  onCapture: (photo: CapturedPhoto) => void;
};

export type CameraScreenController = {
  element: HTMLElement;
  stop: () => void;
};

export function createCameraScreen({ onBack, onCapture }: CameraScreenCallbacks): CameraScreenController {
  const screen = document.createElement("div");
  screen.className = "screen camera-screen";
  screen.innerHTML = `
    <header class="screen-header">
      <div>
        <span class="event-pill">Camera</span>
        <h1>Prepare sua foto</h1>
        <p>Posicione-se na moldura. A contagem regressiva começa ao tocar em “Tirar foto”.</p>
      </div>
    </header>
  `;

  screen.querySelector(".screen-header > div")?.prepend(renderBrandHeader({ small: true }));

  const layout = document.createElement("section");
  layout.className = "camera-layout";

  const previewPanel = document.createElement("div");
  previewPanel.className = "camera-preview-panel";

  const videoWrap = document.createElement("div");
  videoWrap.className = "camera-frame";

  const video = document.createElement("video");
  video.autoplay = true;
  video.muted = true;
  video.playsInline = true;

  const status = document.createElement("p");
  status.className = "camera-status";
  status.hidden = true;
  status.setAttribute("aria-live", "polite");

  const countdownOverlay = document.createElement("div");
  countdownOverlay.className = "camera-countdown";
  countdownOverlay.hidden = true;
  countdownOverlay.setAttribute("aria-hidden", "true");

  const countdownNumber = document.createElement("span");
  countdownNumber.className = "camera-countdown__number";
  const countdownLabel = document.createElement("span");
  countdownLabel.className = "camera-countdown__label";
  countdownLabel.textContent = "Prepare-se";
  countdownOverlay.append(countdownNumber, countdownLabel);

  const debugPanel = createCameraDebugPanel();

  videoWrap.append(video, countdownOverlay);
  previewPanel.append(videoWrap, debugPanel);

  const actions = document.createElement("div");
  actions.className = "camera-actions";

  const startCameraButton = document.createElement("button");
  startCameraButton.type = "button";
  startCameraButton.className = "button button--primary";
  startCameraButton.textContent = "Ativar câmera";
  startCameraButton.hidden = true;
  startCameraButton.disabled = true;

  const captureButton = document.createElement("button");
  captureButton.type = "button";
  captureButton.className = "button button--primary";
  captureButton.textContent = "Tirar foto";
  captureButton.disabled = true;

  const backButton = document.createElement("button");
  backButton.type = "button";
  backButton.className = "button button--ghost";
  backButton.textContent = "Voltar";
  backButton.addEventListener("click", onBack);

  const devicePanel = document.createElement("label");
  devicePanel.className = "camera-device-panel";
  devicePanel.hidden = true;

  const deviceLabel = document.createElement("span");
  deviceLabel.textContent = "Câmera";

  const deviceSelect = document.createElement("select");
  deviceSelect.className = "camera-device-select";
  deviceSelect.setAttribute("aria-label", "Escolher câmera");

  devicePanel.append(deviceLabel, deviceSelect);

  let countdownTimer: number | undefined;
  let isCountingDown = false;

  const cancelCountdown = () => {
    if (countdownTimer !== undefined) {
      window.clearInterval(countdownTimer);
      countdownTimer = undefined;
    }
    isCountingDown = false;
    countdownOverlay.hidden = true;
    captureButton.disabled = false;
    captureButton.textContent = "Tirar foto";
    deviceSelect.disabled = false;
    status.hidden = true;
  };

  const capturePhoto = () => {
    try {
      const photo = captureVideoFrame(video, videoWrap);
      onCapture(photo);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Nao foi possivel capturar a foto.";
      cancelCountdown();
      status.textContent = message;
      status.hidden = false;
      updateCameraDebugPanel(debugPanel, message);
    }
  };

  captureButton.addEventListener("click", () => {
    if (isCountingDown || captureButton.disabled) return;

    isCountingDown = true;
    captureButton.disabled = true;
    deviceSelect.disabled = true;
    countdownOverlay.hidden = false;
    let secondsRemaining = 5;
    countdownNumber.textContent = String(secondsRemaining);
    status.textContent = "Prepare-se! A foto será tirada em 5 segundos.";
    status.hidden = false;

    countdownTimer = window.setInterval(() => {
      secondsRemaining -= 1;
      if (secondsRemaining <= 0) {
        if (countdownTimer !== undefined) window.clearInterval(countdownTimer);
        countdownTimer = undefined;
        isCountingDown = false;
        countdownOverlay.hidden = true;
        deviceSelect.disabled = false;
        capturePhoto();
        return;
      }

      countdownNumber.textContent = String(secondsRemaining);
      status.textContent = `Prepare-se! A foto será tirada em ${secondsRemaining} ${secondsRemaining === 1 ? "segundo" : "segundos"}.`;
    }, 1000);
  });

  startCameraButton.addEventListener("click", () => {
    void startCamera(video, startCameraButton, captureButton, status, debugPanel, devicePanel, deviceSelect);
  });

  deviceSelect.addEventListener("change", () => {
    void changeCameraDevice(video, startCameraButton, captureButton, status, debugPanel, devicePanel, deviceSelect);
  });

  actions.append(status, devicePanel, startCameraButton, captureButton, backButton);
  layout.append(previewPanel, actions);
  screen.append(layout);
  updateCameraDebugPanel(debugPanel);
  void attachExistingOrAutoStartCamera(
    video,
    startCameraButton,
    captureButton,
    status,
    debugPanel,
    devicePanel,
    deviceSelect,
  );

  return {
    element: screen,
    stop: () => {
      if (countdownTimer !== undefined) window.clearInterval(countdownTimer);
      countdownTimer = undefined;
      isCountingDown = false;
      video.srcObject = null;
    },
  };
}

async function attachExistingOrAutoStartCamera(
  video: HTMLVideoElement,
  startCameraButton: HTMLButtonElement,
  captureButton: HTMLButtonElement,
  status: HTMLElement,
  debugPanel: HTMLElement,
  devicePanel: HTMLElement,
  deviceSelect: HTMLSelectElement,
): Promise<void> {
  const activeStream = reuseCameraStream();
  if (activeStream) {
    attachCameraStream(video, activeStream, startCameraButton, captureButton, status, debugPanel, devicePanel, deviceSelect);
    return;
  }

  let autoStartError: string | undefined;

  try {
    status.textContent = "Verificando permissão da câmera...";
    status.hidden = false;
    const autoStartedStream = await tryAutoStartCamera();
    if (autoStartedStream) {
      attachCameraStream(
        video,
        autoStartedStream,
        startCameraButton,
        captureButton,
        status,
        debugPanel,
        devicePanel,
        deviceSelect,
      );
      return;
    }

    autoStartError = getCameraDiagnostics().lastError;
  } catch (error) {
    autoStartError = getCameraErrorMessage(error);
  }

  startCameraButton.hidden = false;
  startCameraButton.disabled = false;
  captureButton.disabled = true;
  status.textContent = autoStartError ?? "";
  status.hidden = !autoStartError;
  await refreshCameraDeviceSelector(devicePanel, deviceSelect, debugPanel).catch(() => undefined);
  updateCameraDebugPanel(debugPanel, autoStartError);
}

async function startCamera(
  video: HTMLVideoElement,
  startCameraButton: HTMLButtonElement,
  captureButton: HTMLButtonElement,
  status: HTMLElement,
  debugPanel: HTMLElement,
  devicePanel: HTMLElement,
  deviceSelect: HTMLSelectElement,
): Promise<void> {
  try {
    status.textContent = "Solicitando acesso à câmera...";
    status.hidden = false;
    startCameraButton.disabled = true;
    updateCameraDebugPanel(debugPanel);

    const activeStream = await startCameraStream();
    attachCameraStream(video, activeStream, startCameraButton, captureButton, status, debugPanel, devicePanel, deviceSelect);
  } catch (error) {
    const message = getCameraErrorMessage(error);
    startCameraButton.disabled = false;
    startCameraButton.hidden = false;
    captureButton.disabled = true;
    status.textContent = message;
    updateCameraDebugPanel(debugPanel, message);
  }
}

async function changeCameraDevice(
  video: HTMLVideoElement,
  startCameraButton: HTMLButtonElement,
  captureButton: HTMLButtonElement,
  status: HTMLElement,
  debugPanel: HTMLElement,
  devicePanel: HTMLElement,
  deviceSelect: HTMLSelectElement,
): Promise<void> {
  const deviceId = deviceSelect.value;
  if (!deviceId) return;

  try {
    status.textContent = "Trocando câmera...";
    status.hidden = false;
    deviceSelect.disabled = true;
    captureButton.disabled = true;
    updateCameraDebugPanel(debugPanel);

    const stream = await switchCameraDevice(deviceId);
    attachCameraStream(video, stream, startCameraButton, captureButton, status, debugPanel, devicePanel, deviceSelect);
  } catch (error) {
    const message = getCameraErrorMessage(error);
    startCameraButton.disabled = false;
    startCameraButton.hidden = false;
    captureButton.disabled = true;
    status.textContent = message;
    status.hidden = false;
    updateCameraDebugPanel(debugPanel, message);
    await refreshCameraDeviceSelector(devicePanel, deviceSelect, debugPanel).catch(() => undefined);
  } finally {
    deviceSelect.disabled = false;
  }
}

function attachCameraStream(
  video: HTMLVideoElement,
  stream: MediaStream,
  startCameraButton: HTMLButtonElement,
  captureButton: HTMLButtonElement,
  status: HTMLElement,
  debugPanel: HTMLElement,
  devicePanel: HTMLElement,
  deviceSelect: HTMLSelectElement,
): void {
  video.srcObject = stream;
  void video.play().catch(() => undefined);
  startCameraButton.hidden = true;
  startCameraButton.disabled = true;
  captureButton.disabled = false;
  status.hidden = true;
  updateCameraDebugPanel(debugPanel);
  void refreshCameraDeviceSelector(devicePanel, deviceSelect, debugPanel).catch(() => undefined);
}

function getCameraErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Não foi possível iniciar a câmera.";
}

async function refreshCameraDeviceSelector(
  devicePanel: HTMLElement,
  deviceSelect: HTMLSelectElement,
  debugPanel: HTMLElement,
): Promise<void> {
  const devices = (await listCameraDevices()).filter((device) => device.deviceId);
  deviceSelect.replaceChildren(
    ...devices.map((device) => {
      const option = document.createElement("option");
      option.value = device.deviceId;
      option.textContent = device.label;
      return option;
    }),
  );

  const selectedDeviceId = getSelectedCameraDeviceId();
  if (selectedDeviceId && devices.some((device) => device.deviceId === selectedDeviceId)) {
    deviceSelect.value = selectedDeviceId;
  }

  devicePanel.hidden = devices.length <= 1;
  updateCameraDebugPanel(debugPanel);
}

function createCameraDebugPanel(): HTMLElement {
  const panel = document.createElement("pre");
  panel.className = "camera-debug";
  panel.hidden = true;
  return panel;
}

function updateCameraDebugPanel(panel: HTMLElement, lastError?: string): void {
  const diagnostics = getCameraDiagnostics(lastError);
  const message = [
    "Diagnostico da camera",
    `isSecureContext: ${diagnostics.isSecureContext}`,
    `protocol: ${diagnostics.protocol}`,
    `hostname: ${diagnostics.hostname}`,
    `hasMediaDevices: ${diagnostics.hasMediaDevices}`,
    `hasGetUserMedia: ${diagnostics.hasGetUserMedia}`,
    `hasActiveStream: ${diagnostics.hasActiveStream}`,
    `isStartingCamera: ${diagnostics.isStartingCamera}`,
    `preferredDeviceId: ${diagnostics.preferredDeviceId || "-"}`,
    `ultimo erro: ${diagnostics.lastError || "-"}`,
  ].join("\n");
  panel.textContent = message;
  if (import.meta.env.DEV) console.debug(message);
}
