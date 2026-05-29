import { renderBrandHeader } from "./brandHeader";
import { getTechnicalErrorMessage } from "./config/api";
import { DEFAULT_PHOTO_HISTORY_LIMIT, loadPhotoHistory } from "./storage/photoHistory";
import type { PhotoHistoryItem } from "./types";

type HomeScreenCallbacks = {
  onStart: () => void;
};

export function createHomeScreen({ onStart }: HomeScreenCallbacks): HTMLElement {
  const screen = document.createElement("div");
  screen.className = "screen home-screen";

  const hero = document.createElement("section");
  hero.className = "home-hero";
  hero.innerHTML = `
    <div class="home-hero__content">
      <span class="event-pill">EXPERI&Ecirc;NCIA COM IA</span>
      <h1>Fotos de IA</h1>
      <p>Tire uma foto, escolha um estilo e receba uma imagem transformada por IA.</p>
    </div>
    <div class="home-showcase">
      <section id="como-funciona" class="steps-panel" aria-label="Como funciona">
        <div class="step-card">
          <span>1</span>
          <strong>Enquadre-se</strong>
          <p>Posicione seu rosto dentro da moldura, ajuste-se bem na c&acirc;mera e tire sua foto para iniciar a experi&ecirc;ncia.</p>
        </div>
        <div class="step-card">
          <span>2</span>
          <strong>Escolha seu estilo</strong>
          <p>Selecione um visual criativo para transformar sua imagem com IA, escolhendo entre as op&ccedil;&otilde;es dispon&iacute;veis ou um prompt personalizado.</p>
        </div>
        <div class="step-card">
          <span>3</span>
          <strong>Baixe sua foto</strong>
          <p>Escaneie o QR Code ou utilize a op&ccedil;&atilde;o de download para salvar a imagem final diretamente no seu celular.</p>
        </div>
      </section>
      <div class="home-visual" aria-hidden="true">
        <div class="home-visual__frame">
          <span class="scanner-corner scanner-corner--top-left"></span>
          <span class="scanner-corner scanner-corner--top-right"></span>
          <span class="scanner-corner scanner-corner--bottom-left"></span>
          <span class="scanner-corner scanner-corner--bottom-right"></span>
          <div class="scanner-avatar">
            <div class="scanner-avatar__head"></div>
            <div class="scanner-avatar__body"></div>
          </div>
          <div class="home-visual__scan"></div>
        </div>
      </div>
      <p class="privacy-note privacy-note--home">
        Ao continuar, voc&ecirc; autoriza o uso da sua foto apenas para gerar sua imagem no Fotos de IA.
      </p>
    </div>
  `;

  const content = hero.querySelector(".home-hero__content");
  content?.prepend(renderBrandHeader());

  const actions = document.createElement("div");
  actions.className = "home-actions";

  const startButton = document.createElement("button");
  startButton.type = "button";
  startButton.className = "button button--primary";
  startButton.innerHTML = "Come&ccedil;ar";
  startButton.addEventListener("click", onStart);

  actions.append(startButton);
  content?.append(actions);
  screen.append(hero, createPhotoHistoryBar(screen));
  return screen;
}

function createPhotoHistoryBar(screen: HTMLElement): HTMLElement {
  const historyBar = document.createElement("section");
  historyBar.className = "home-history";
  historyBar.setAttribute("aria-label", "Historico de fotos geradas");

  const header = document.createElement("div");
  header.className = "home-history__header";

  const title = document.createElement("strong");
  title.textContent = "Ultimas fotos";

  const status = document.createElement("p");
  status.className = "home-history__status";
  status.textContent = "Carregando historico...";

  header.append(title, status);

  const viewport = document.createElement("div");
  viewport.className = "home-history__viewport";

  const track = document.createElement("div");
  track.className = "home-history__track";
  viewport.append(track);

  historyBar.append(header, viewport);

  const refreshHistory = () => {
    void renderPhotoHistory(track, status);
  };

  refreshHistory();
  attachHistoryRefreshListener(screen, refreshHistory);

  return historyBar;
}

async function renderPhotoHistory(track: HTMLElement, status: HTMLElement): Promise<void> {
  try {
    const history = await loadPhotoHistory(DEFAULT_PHOTO_HISTORY_LIMIT);
    track.replaceChildren();
    track.classList.remove("home-history__track--animated");

    if (!history.length) {
      status.textContent = "Nenhuma foto gerada ainda.";
      return;
    }

    status.textContent = "";
    const visiblePhotos = history.slice(0, DEFAULT_PHOTO_HISTORY_LIMIT);
    const shouldAnimate = visiblePhotos.length > 1;
    const groups = shouldAnimate ? [visiblePhotos, visiblePhotos] : [visiblePhotos];

    track.classList.toggle("home-history__track--animated", shouldAnimate);
    track.style.setProperty("--history-duration", `${Math.max(18, visiblePhotos.length * 2.8)}s`);
    track.append(...groups.map((items, index) => createHistoryGroup(items, index > 0)));
  } catch (error) {
    console.warn("Nao foi possivel carregar historico de fotos.", getTechnicalErrorMessage(error));
    track.replaceChildren();
    track.classList.remove("home-history__track--animated");
    status.textContent = "Nenhuma foto gerada ainda.";
  }
}

function createHistoryGroup(items: PhotoHistoryItem[], isClone: boolean): HTMLElement {
  const group = document.createElement("div");
  group.className = "home-history__group";
  group.append(...items.map((item) => createHistoryThumbnail(item, isClone)));
  return group;
}

function createHistoryThumbnail(item: PhotoHistoryItem, isClone = false): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "home-history__thumb";
  button.setAttribute("aria-label", `Abrir foto gerada em ${formatHistoryDate(item.createdAt)}`);
  if (isClone) {
    button.tabIndex = -1;
    button.setAttribute("aria-hidden", "true");
  }

  const image = document.createElement("img");
  image.src = item.url;
  image.alt = "Foto gerada";
  image.loading = "lazy";

  button.append(image);
  button.addEventListener("click", () => openHistoryImageModal(item));

  return button;
}

function openHistoryImageModal(item: PhotoHistoryItem): void {
  const overlay = document.createElement("div");
  overlay.className = "photo-history-modal";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "Foto gerada ampliada");

  const closeButton = document.createElement("button");
  closeButton.type = "button";
  closeButton.className = "photo-history-modal__close";
  closeButton.textContent = "X";
  closeButton.setAttribute("aria-label", "Fechar foto ampliada");

  const image = document.createElement("img");
  image.className = "photo-history-modal__image";
  image.src = item.url;
  image.alt = `Foto gerada em ${formatHistoryDate(item.createdAt)}`;

  const closeModal = () => {
    window.removeEventListener("keydown", handleKeyDown);
    document.body.classList.remove("has-photo-history-modal");
    overlay.remove();
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") closeModal();
  };

  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) closeModal();
  });
  closeButton.addEventListener("click", closeModal);
  window.addEventListener("keydown", handleKeyDown);

  overlay.append(closeButton, image);
  document.body.classList.add("has-photo-history-modal");
  document.body.append(overlay);
  closeButton.focus();
}

function attachHistoryRefreshListener(screen: HTMLElement, refreshHistory: () => void): void {
  const abortController = new AbortController();

  window.addEventListener("fotos-de-ia:history-updated", refreshHistory, {
    signal: abortController.signal,
  });

  window.setTimeout(() => {
    const parent = screen.parentElement;
    if (!parent) return;

    const observer = new MutationObserver(() => {
      if (screen.isConnected) return;
      abortController.abort();
      observer.disconnect();
    });

    observer.observe(parent, { childList: true });
  }, 0);
}

function formatHistoryDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "data desconhecida";

  return date.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}
