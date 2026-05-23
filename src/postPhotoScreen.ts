import { renderBrandHeader } from "./brandHeader";
import { createQRCodePlaceholder } from "./qrCode";
import { createStyleSelector } from "./styleSelector";
import type { AIStyle, CapturedPhoto, GeneratedImageResult } from "./types";

const processingMessages = [
  "Preparando sua foto...",
  "Enviando para a IA...",
  "Gerando a imagem final...",
  "Quase pronto...",
];

type ShellOptions = {
  stateClass: string;
  title: string;
  subtitle: string;
  selectedStyle?: AIStyle;
  content: HTMLElement;
};

type StyleSelectionOptions = {
  photo: CapturedPhoto;
  selectedStyle: AIStyle;
  onSelectStyle: (style: AIStyle) => void;
  onGenerate: () => void;
  onRetake: () => void;
};

type ResultOptions = {
  result: GeneratedImageResult;
  onNewPhoto: () => void;
  onChooseAnotherStyle: () => void;
  onPrint: () => void;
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
  onSelectStyle,
  onGenerate,
  onRetake,
}: StyleSelectionOptions): HTMLElement {
  const content = document.createElement("section");
  content.className = "preview-layout";

  const photoPanel = document.createElement("div");
  photoPanel.className = "photo-preview-card";
  photoPanel.innerHTML = `
    <span class="eyebrow">Foto capturada</span>
    <img src="${photo.dataUrl}" alt="Prévia da foto capturada" />
    <p class="privacy-note">Sua foto será usada apenas para gerar este resultado.</p>
  `;

  const controls = document.createElement("div");
  controls.className = "selection-panel";
  controls.innerHTML = `
    <div>
      <span class="eyebrow">Transformação por IA</span>
      <h2>Escolha um estilo</h2>
    </div>
  `;

  controls.append(
    createStyleSelector({
      selectedStyleId: selectedStyle.id,
      onSelect: onSelectStyle,
    }),
  );

  const actions = document.createElement("div");
  actions.className = "action-row";
  actions.append(
    createButton("Tirar nova foto", onRetake, "button button--ghost"),
    createButton("Gerar com IA", onGenerate, "button button--primary"),
  );

  controls.append(actions);
  content.append(photoPanel, controls);

  return renderShell({
    stateClass: "style-selection",
    title: "Sua foto está pronta",
    subtitle: "Escolha um estilo e gere a imagem final.",
    selectedStyle,
    content,
  });
}

export function showProcessingState(selectedStyle: AIStyle): { element: HTMLElement; stop: () => void } {
  let messageIndex = 0;
  const content = document.createElement("section");
  content.className = "message-panel";
  content.innerHTML = `
    <div class="loader" aria-hidden="true"></div>
    <h2 id="processing-message">${processingMessages[messageIndex]}</h2>
    <p>Aguarde enquanto a cabine cria sua imagem.</p>
  `;

  const element = renderShell({
    stateClass: "processing",
    title: "Criando sua imagem",
    subtitle: "Esse processo leva poucos segundos.",
    selectedStyle,
    content,
  });

  const timer = window.setInterval(() => {
    messageIndex = (messageIndex + 1) % processingMessages.length;
    const message = element.querySelector("#processing-message");
    if (message) message.textContent = processingMessages[messageIndex];
  }, 850);

  return {
    element,
    stop: () => window.clearInterval(timer),
  };
}

export function showResultState({ result, onNewPhoto, onChooseAnotherStyle, onPrint }: ResultOptions): HTMLElement {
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
  generatedLabel.textContent = `Gerada: ${result.style.title}`;

  const resultImage = document.createElement("img");
  resultImage.alt = "Imagem gerada por IA";
  resultImage.style.display = "none";

  const statusText = document.createElement("p");
  statusText.className = "image-load-status";
  statusText.textContent = "Carregando resultado...";

  const downloadPanel = document.createElement("aside");
  downloadPanel.className = "download-panel";
  downloadPanel.append(createQRCodePlaceholder(result.downloadUrl));
  const downloadLink = createLinkButton("Baixar imagem", result.downloadUrl, "button button--primary", true);
  downloadPanel.append(
    downloadLink,
    createButton("Imprimir", onPrint, "button button--ghost"),
    createButton("Outro estilo", onChooseAnotherStyle, "button button--ghost"),
    createButton("Nova foto", onNewPhoto, "button button--ghost"),
  );

  let triedFallback = false;

  resultImage.onload = () => {
    statusText.textContent = "Imagem gerada com sucesso!";
    resultImage.style.display = "block";
    downloadLink.href = resultImage.src;
  };

  resultImage.onerror = () => {
    if (!triedFallback) {
      triedFallback = true;
      statusText.textContent = "Carregando resultado alternativo...";
      resultImage.style.display = "none";
      resultImage.src = result.fallbackImageUrl;
      return;
    }

    statusText.textContent = "Não foi possível carregar a imagem. Tente novamente.";
    resultImage.style.display = "none";
  };

  generatedCard.append(generatedLabel, resultImage, statusText);
  resultImage.src = result.generatedImageUrl;

  content.append(generatedCard);
  content.append(downloadPanel);

  return renderShell({
    stateClass: "result",
    title: "Sua imagem está pronta",
    subtitle: "Baixe pelo QR Code, salve no dispositivo ou envie para impressão.",
    selectedStyle: result.style,
    content,
  });
}

export function showErrorState({ message, onTryAgain, onRetake }: ErrorOptions): HTMLElement {
  const content = document.createElement("section");
  content.className = "message-panel";
  content.innerHTML = `
    <div class="status-icon status-icon--error" aria-hidden="true">!</div>
    <h2>Falha na geração</h2>
    <p>${message}</p>
  `;
  content.append(
    createButton("Tentar novamente", onTryAgain, "button button--primary"),
    createButton("Tirar nova foto", onRetake, "button button--ghost"),
  );

  return renderShell({
    stateClass: "error",
    title: "Vamos tentar de novo",
    subtitle: "A foto continua disponivel para uma nova tentativa.",
    content,
  });
}

function renderShell({ stateClass, title, subtitle, selectedStyle, content }: ShellOptions): HTMLElement {
  const screen = document.createElement("div");
  screen.className = `screen screen--${stateClass}`;

  const statusChip = selectedStyle
    ? `<div class="status-chip" aria-label="Estilo selecionado"><span></span>${selectedStyle.title}</div>`
    : "";

  screen.innerHTML = `
    <header class="screen-header">
      <div>
        <span class="event-pill">Cabine IA</span>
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

function createLinkButton(
  label: string,
  href: string,
  className: string,
  download = false,
): HTMLAnchorElement {
  const link = document.createElement("a");
  link.className = className;
  link.href = href;
  link.textContent = label;
  if (download) link.setAttribute("download", "cabine-ia-resultado.jpg");
  return link;
}
