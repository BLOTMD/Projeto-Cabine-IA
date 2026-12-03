import { renderBrandHeader } from "./brandHeader";
import { createQRCode, createQrWarning, isPublicImageUrl } from "./qr/qrCode";
import { createStyleSelector } from "./styleSelector";
import { getTechnicalErrorMessage, getUserFacingErrorMessage } from "./config/api";
import { downloadFinalImage } from "./downloadFinalImage";
import { uploadFinalPhoto } from "./storage/uploadPhoto";
import { getPhotoTemplate } from "./editor/templates";
import { getRandomAnimePrompt, getRandomFunnyPrompt } from "./randomPrompts";
import type { CapturedPhoto, PhotoTemplate, ProcessedPhotoResult } from "./types";

const processingMessages = [
  "Preparando sua foto...",
  "Enviando para a IA...",
  "Gerando sua versao divertida...",
  "Salvando resultado para o QR Code...",
];

type ShellOptions = {
  stateClass: string;
  title: string;
  subtitle: string;
  selectedStyle?: PhotoTemplate;
  content: HTMLElement;
};

type StyleSelectionOptions = {
  photo: CapturedPhoto;
  selectedStyle: PhotoTemplate;
  customPrompt: string;
  onSelectStyle: (style: PhotoTemplate) => void;
  onCustomPromptChange: (prompt: string) => void;
  onGenerate: () => void;
  onRetake: () => void;
};

type ResultOptions = {
  result: ProcessedPhotoResult;
  onNewPhoto: () => void;
  onBackHome: () => void;
  onChooseAnotherStyle: () => void;
  onRegenerate: () => void;
};

type ErrorOptions = {
  message: string;
  onTryAgain: () => void;
  onRetake: () => void;
};

export function showPreviewState(options: StyleSelectionOptions): HTMLElement {
  return showStyleSelectionState(options);
}

export function showStyleSelectionState({
  photo,
  selectedStyle,
  customPrompt,
  onSelectStyle,
  onCustomPromptChange,
  onGenerate,
  onRetake,
}: StyleSelectionOptions): HTMLElement {
  const content = document.createElement("section");
  content.className = "preview-layout";

  const photoPanel = document.createElement("div");
  photoPanel.className = "photo-preview-card";
  photoPanel.innerHTML = `
    <span class="eyebrow">Foto capturada</span>
    <img src="${photo.dataUrl}" alt="Previa da foto capturada" />
  `;

  const controls = document.createElement("div");
  controls.className = "selection-panel";
  controls.innerHTML = `
    <div>
      <span class="eyebrow">OpenAI Image API</span>
      <h2>Escolha um estilo</h2>
    </div>
  `;

  controls.append(
    createStyleSelector({
      selectedStyleId: selectedStyle.id,
      onSelect: onSelectStyle,
      onRandomAnime: () => {
        onCustomPromptChange(getRandomAnimePrompt());
        onSelectStyle(getPhotoTemplate("prompt-personalizado"));
      },
    }),
  );

  const customPromptPanel = document.createElement("div");
  customPromptPanel.className = "custom-prompt-panel";

  const customPromptInput = document.createElement("textarea");
  customPromptInput.className = "custom-prompt-input";
  customPromptInput.placeholder = "Digite um prompt personalizado ou escolha um estilo acima";
  customPromptInput.value = customPrompt;
  customPromptInput.rows = 4;
  customPromptInput.addEventListener("input", () => {
    onCustomPromptChange(customPromptInput.value);
  });

  const randomPromptButton = document.createElement("button");
  randomPromptButton.type = "button";
  randomPromptButton.className = "button button--ghost random-prompt-button";
  randomPromptButton.textContent = "🎲 Prompt aleatório engraçado";
  randomPromptButton.setAttribute("aria-label", "Inserir um prompt aleatorio engraçado e selecionar prompt personalizado");
  randomPromptButton.addEventListener("click", () => {
    onCustomPromptChange(getRandomFunnyPrompt());
    onSelectStyle(getPhotoTemplate("prompt-personalizado"));
  });

  customPromptPanel.append(randomPromptButton, customPromptInput);
  controls.append(customPromptPanel);

  const actions = document.createElement("div");
  actions.className = "action-row";
  const generateButton = createButton("Gerar", () => {
    generateButton.disabled = true;
    generateButton.textContent = "Gerando...";
    onGenerate();
  }, "button button--primary");

  actions.append(
    createButton("Tirar nova foto", onRetake, "button button--ghost"),
    generateButton,
  );

  controls.append(actions);
  content.append(photoPanel, controls);

  return renderShell({
    stateClass: "style-selection",
    title: "Sua foto esta pronta",
    subtitle: "Escolha um estilo para gerar a imagem final com IA.",
    selectedStyle,
    content,
  });
}

export function showProcessingState(selectedStyle: PhotoTemplate): { element: HTMLElement; stop: () => void } {
  let messageIndex = 0;
  const styleMessage = `Gerando sua versao ${selectedStyle.name.toLowerCase()}...`;
  const messages = [...processingMessages];
  messages[2] = styleMessage;
  const content = document.createElement("section");
  content.className = "message-panel";
  content.innerHTML = `
    <div class="loader" aria-hidden="true"></div>
    <h2 id="processing-message">${messages[messageIndex]}</h2>
    <p>Gerando imagem com IA. Se a OpenAI falhar, uma versao local sera criada automaticamente.</p>
  `;

  const element = renderShell({
    stateClass: "processing",
    title: "Criando sua imagem",
    subtitle: "A imagem sera salva no servidor local para o QR Code.",
    selectedStyle,
    content,
  });

  const timer = window.setInterval(() => {
    messageIndex = (messageIndex + 1) % messages.length;
    const message = element.querySelector("#processing-message");
    if (message) message.textContent = messages[messageIndex];
  }, 850);

  return {
    element,
    stop: () => window.clearInterval(timer),
  };
}

export function showResultState({
  result,
  onNewPhoto,
  onBackHome,
  onChooseAnotherStyle,
  onRegenerate,
}: ResultOptions): HTMLElement {
  const content = document.createElement("section");
  content.className = "result-layout";
  content.innerHTML = `
    <div class="image-card">
      <span class="eyebrow">Original</span>
      <img src="${result.originalImageUrl}" alt="Foto original capturada" />
    </div>
  `;

  const generatedCard = document.createElement("div");
  generatedCard.className = "image-card image-card--generated";

  const generatedLabel = document.createElement("span");
  generatedLabel.className = "eyebrow";
  generatedLabel.textContent = result.aiGenerated ? `IA OpenAI: ${result.style.name}` : `PNG local: ${result.style.name}`;

  const resultImage = document.createElement("img");
  resultImage.alt = "Imagem final processada localmente";
  resultImage.src = result.processedImageUrl;

  const statusText = result.warning ? document.createElement("p") : undefined;
  if (statusText) {
    statusText.className = "image-load-status";
    statusText.textContent = result.warning ?? "";
  }

  const downloadPanel = document.createElement("aside");
  downloadPanel.className = "download-panel";

  const qrContainer = document.createElement("div");
  qrContainer.className = "qr-slot";
  qrContainer.append(createQrWarning("Preparando QR Code..."));

  const downloadStatus = document.createElement("p");
  downloadStatus.className = "download-status";
  downloadStatus.hidden = true;

  downloadPanel.append(
    qrContainer,
    createButton("Baixar", () => {
      downloadStatus.hidden = true;
      void downloadFinalImage(result.downloadUrl || result.processedImageUrl).catch((error) => {
        downloadStatus.textContent = error instanceof Error
          ? error.message
          : "Nao foi possivel baixar a imagem.";
        downloadStatus.hidden = false;
      });
    }, "button button--primary"),
    downloadStatus,
    createButton("Gerar novamente", onRegenerate, "button button--ghost"),
    createButton("Outro estilo", onChooseAnotherStyle, "button button--ghost"),
    createButton("Nova foto", onNewPhoto, "button button--ghost"),
    createButton("Voltar à tela inicial", onBackHome, "button button--ghost"),
  );

  generatedCard.append(generatedLabel, resultImage);
  if (statusText) generatedCard.append(statusText);
  content.append(generatedCard, downloadPanel);
  void renderQrCode(result, qrContainer);

  return renderShell({
    stateClass: "result",
    title: "Sua imagem esta pronta",
    subtitle: "Escaneie o QR Code para abrir a pagina de salvamento.",
    selectedStyle: result.style,
    content,
  });
}

async function renderQrCode(result: ProcessedPhotoResult, container: HTMLElement): Promise<void> {
  try {
    const existingPhotoPageUrl = getExistingPhotoPageUrl(result.processedImageUrl);
    if (existingPhotoPageUrl && isPublicImageUrl(existingPhotoPageUrl)) {
      container.replaceChildren(createQRCode(existingPhotoPageUrl));
      return;
    }

    const publicUrl = await uploadFinalPhoto(result.processedImageUrl);
    container.replaceChildren(createQRCode(publicUrl));
  } catch (error) {
    console.warn("Falha ao preparar QR Code.", getTechnicalErrorMessage(error));
    const message = getUserFacingErrorMessage(
      error,
      "Nao foi possivel preparar o QR Code. Verifique se o backend esta aberto.",
    );
    container.replaceChildren(
      createQrWarning(message),
    );
  }
}

function getExistingPhotoPageUrl(value: string): string | undefined {
  try {
    const url = new URL(value, window.location.href);
    const pathname = url.pathname.toLowerCase();

    if (pathname.startsWith("/photo/") || pathname.startsWith("/download/")) {
      return url.toString();
    }

    const match = url.pathname.match(/\/uploads\/generated\/(generated-\d{8}-\d{6}-[a-z0-9]{6})\.png$/i);
    if (!match) return undefined;

    url.pathname = `/photo/${match[1]}`;
    url.search = "";
    url.hash = "";
    return url.toString();
  } catch {
    return undefined;
  }
}

export function showErrorState({ message, onTryAgain, onRetake }: ErrorOptions): HTMLElement {
  const content = document.createElement("section");
  content.className = "message-panel";
  content.innerHTML = `
    <div class="status-icon status-icon--error" aria-hidden="true">!</div>
    <h2>Falha no processamento</h2>
    <p>${message}</p>
  `;
  content.append(
    createButton("Tentar novamente", onTryAgain, "button button--primary"),
    createButton("Tirar nova foto", onRetake, "button button--ghost"),
  );

  return renderShell({
    stateClass: "error",
    title: "Vamos tentar de novo",
    subtitle: "A foto continua disponivel para uma nova tentativa local.",
    content,
  });
}

function renderShell({ stateClass, title, subtitle, selectedStyle, content }: ShellOptions): HTMLElement {
  const screen = document.createElement("div");
  screen.className = `screen screen--${stateClass}`;

  const statusChip = selectedStyle
    ? `<div class="status-chip" aria-label="Estilo selecionado"><span></span>${selectedStyle.name}</div>`
    : "";

  screen.innerHTML = `
    <header class="screen-header">
      <div>
        <span class="event-pill">Fotos de IA local</span>
        <h1>${title}</h1>
        <p>${subtitle}</p>
      </div>
      ${statusChip}
    </header>
  `;

  screen.querySelector(".screen-header > div")?.prepend(renderBrandHeader({ small: true }));
  screen.append(content);
  return screen;
}

function createButton(label: string, onClick: () => void, className: string): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = label;
  button.addEventListener("click", onClick);
  return button;
}
