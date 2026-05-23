import { stopMediaStream } from "./cleanup";
import { renderBrandHeader } from "./brandHeader";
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

  const status = document.createElement("p");
  status.className = "camera-status";
  status.textContent = "Solicitando acesso à câmera...";

  videoWrap.append(video);
  previewPanel.append(videoWrap, status);

  const actions = document.createElement("div");
  actions.className = "camera-actions";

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
    stopMediaStream(stream);
    onBack();
  });

  captureButton.addEventListener("click", () => {
    if (!video.videoWidth || !video.videoHeight) {
      status.textContent = "A câmera ainda está carregando. Aguarde um instante.";
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const context = canvas.getContext("2d");
    if (!context) {
      status.textContent = "Não foi possível capturar a foto neste navegador.";
      return;
    }

    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const photo: CapturedPhoto = {
      dataUrl: canvas.toDataURL("image/jpeg", 0.92),
      createdAt: Date.now(),
    };

    stopMediaStream(stream);
    onCapture(photo);
  });

  actions.append(captureButton, backButton);
  layout.append(previewPanel, actions);
  screen.append(layout);

  startCamera(video, captureButton, status).then((activeStream) => {
    stream = activeStream;
  });

  return {
    element: screen,
    stop: () => stopMediaStream(stream),
  };
}

async function startCamera(
  video: HTMLVideoElement,
  captureButton: HTMLButtonElement,
  status: HTMLElement,
): Promise<MediaStream | undefined> {
  if (!navigator.mediaDevices?.getUserMedia) {
    status.textContent = "Este navegador não suporta acesso à câmera.";
    return undefined;
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: "user",
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: false,
    });

    video.srcObject = stream;
    captureButton.disabled = false;
    status.textContent = "Câmera pronta.";
    return stream;
  } catch (error) {
    captureButton.disabled = true;
    status.textContent = getCameraErrorMessage(error);
    return undefined;
  }
}

function getCameraErrorMessage(error: unknown): string {
  if (error instanceof DOMException) {
    if (error.name === "NotAllowedError" || error.name === "SecurityError") {
      return "Permissão da câmera negada. Autorize o acesso para tirar a foto.";
    }

    if (error.name === "NotFoundError" || error.name === "DevicesNotFoundError") {
      return "Câmera não encontrada neste dispositivo.";
    }
  }

  return "Não foi possível abrir a câmera. Verifique o dispositivo e tente novamente.";
}
