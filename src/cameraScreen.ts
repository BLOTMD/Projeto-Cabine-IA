import { renderBrandHeader } from "./brandHeader";
import {
  captureVideoFrame,
  getCameraDiagnostics,
  startCameraStream,
  stopCameraStream,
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
  let stream: MediaStream | undefined;

  const screen = document.createElement("div");
  screen.className = "screen camera-screen";
  screen.innerHTML = `
    <header class="screen-header">
      <div>
        <span class="event-pill">Câmera</span>
        <h1>Prepare sua foto</h1>
        <p>Posicione-se na moldura e olhe para a câmera.</p>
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

  const guide = document.createElement("div");
  guide.className = "person-guide";
  guide.setAttribute("aria-hidden", "true");
  guide.innerHTML = `
    <div class="person-guide__center"></div>
    <div class="person-guide__head"></div>
    <div class="person-guide__shoulders"></div>
    <div class="person-guide__label">Centralize seu rosto aqui</div>
  `;

  const status = document.createElement("p");
  status.className = "camera-status";
  status.textContent = "Toque em Ativar câmera para liberar o preview.";

  const debugPanel = createCameraDebugPanel();

  videoWrap.append(video, guide);
  previewPanel.append(videoWrap, status, debugPanel);

  const actions = document.createElement("div");
  actions.className = "camera-actions";

  const startCameraButton = document.createElement("button");
  startCameraButton.type = "button";
  startCameraButton.className = "button button--primary";
  startCameraButton.textContent = "Ativar câmera";

  const captureButton = document.createElement("button");
  captureButton.type = "button";
  captureButton.className = "button button--primary";
  captureButton.textContent = "Tirar foto";
  captureButton.disabled = true;

  const backButton = document.createElement("button");
  backButton.type = "button";
  backButton.className = "button button--ghost";
  backButton.textContent = "Voltar";
  backButton.addEventListener("click", () => {
    stopCameraStream(stream);
    onBack();
  });

  captureButton.addEventListener("click", () => {
    try {
      const photo = captureVideoFrame(video, videoWrap);
      stopCameraStream(stream);
      onCapture(photo);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Não foi possível capturar a foto.";
      status.textContent = message;
      updateCameraDebugPanel(debugPanel, message);
    }
  });

  startCameraButton.addEventListener("click", () => {
    void startCamera(video, startCameraButton, captureButton, status, debugPanel).then((activeStream) => {
      stream = activeStream;
    });
  });

  actions.append(startCameraButton, captureButton, backButton);
  layout.append(previewPanel, actions);
  screen.append(layout);
  updateCameraDebugPanel(debugPanel);

  return {
    element: screen,
    stop: () => stopCameraStream(stream),
  };
}

async function startCamera(
  video: HTMLVideoElement,
  startCameraButton: HTMLButtonElement,
  captureButton: HTMLButtonElement,
  status: HTMLElement,
  debugPanel: HTMLElement,
): Promise<MediaStream | undefined> {
  try {
    status.textContent = "Solicitando acesso à câmera...";
    startCameraButton.disabled = true;
    updateCameraDebugPanel(debugPanel);

    const activeStream = await startCameraStream();
    video.srcObject = activeStream;
    startCameraButton.textContent = "Câmera ativa";
    captureButton.disabled = false;
    status.textContent = "Câmera pronta.";
    updateCameraDebugPanel(debugPanel);
    return activeStream;
  } catch (error) {
    const message = getCameraErrorMessage(error);
    startCameraButton.disabled = false;
    captureButton.disabled = true;
    status.textContent = message;
    updateCameraDebugPanel(debugPanel, message);
    return undefined;
  }
}

function getCameraErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Não foi possível abrir a câmera. Verifique o dispositivo e tente novamente.";
}

function createCameraDebugPanel(): HTMLElement {
  const panel = document.createElement("pre");
  panel.className = "camera-debug";
  panel.hidden = !import.meta.env.DEV;
  return panel;
}

function updateCameraDebugPanel(panel: HTMLElement, lastError?: string): void {
  if (!import.meta.env.DEV) return;

  const diagnostics = getCameraDiagnostics(lastError);
  panel.textContent = [
    "Diagnóstico da câmera",
    `isSecureContext: ${diagnostics.isSecureContext}`,
    `protocol: ${diagnostics.protocol}`,
    `hostname: ${diagnostics.hostname}`,
    `hasMediaDevices: ${diagnostics.hasMediaDevices}`,
    `hasGetUserMedia: ${diagnostics.hasGetUserMedia}`,
    `último erro: ${diagnostics.lastError || "-"}`,
  ].join("\n");
}
