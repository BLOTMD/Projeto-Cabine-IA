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
  viewport.tabIndex = 0;
  viewport.setAttribute("role", "region");
  viewport.setAttribute("aria-label", "Fotos recentes. Arraste para os lados para explorar.");

  const track = document.createElement("div");
  track.className = "home-history__track";
  viewport.append(track);

  historyBar.append(header, viewport);
  attachHistoryDrag(viewport, screen);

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

    if (!history.length) {
      status.textContent = "Nenhuma foto gerada ainda.";
      return;
    }

    status.textContent = "Segure e arraste para explorar · Toque para ampliar";
    const visiblePhotos = history.slice(0, DEFAULT_PHOTO_HISTORY_LIMIT);
    track.append(
      createHistoryGroup(visiblePhotos),
      ...(visiblePhotos.length > 1 ? [createHistoryGroup(visiblePhotos, true)] : []),
    );
  } catch (error) {
    console.warn("Nao foi possivel carregar historico de fotos.", getTechnicalErrorMessage(error));
    track.replaceChildren();
    status.textContent = "Nenhuma foto gerada ainda.";
  }
}

function createHistoryGroup(items: PhotoHistoryItem[], isClone = false): HTMLElement {
  const group = document.createElement("div");
  group.className = "home-history__group";
  if (isClone) group.setAttribute("aria-hidden", "true");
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

function attachHistoryDrag(viewport: HTMLElement, screen: HTMLElement): void {
  let pointerId: number | undefined;
  let startX = 0;
  let startScrollLeft = 0;
  let didDrag = false;
  let suppressClick = false;
  let isHovered = false;
  let isFocused = false;
  let isTouching = false;
  let lastFrameTime = 0;
  let animationFrame = 0;
  const controller = new AbortController();

  viewport.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "touch") return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    pointerId = event.pointerId;
    startX = event.clientX;
    startScrollLeft = viewport.scrollLeft;
    didDrag = false;
    viewport.classList.add("is-dragging");
  });
  viewport.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "mouse") isHovered = true;
  });
  viewport.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "mouse") isHovered = false;
  });
  viewport.addEventListener("focusin", () => { isFocused = true; });
  viewport.addEventListener("focusout", (event) => {
    if (!viewport.contains(event.relatedTarget as Node | null)) isFocused = false;
  });
  viewport.addEventListener("touchstart", () => { isTouching = true; }, { passive: true });
  viewport.addEventListener("touchend", () => { isTouching = false; }, { passive: true });
  viewport.addEventListener("touchcancel", () => { isTouching = false; }, { passive: true });

  window.addEventListener("pointermove", (event) => {
    if (event.pointerId !== pointerId) return;
    const distance = event.clientX - startX;
    if (Math.abs(distance) > 5) didDrag = true;
    if (didDrag) {
      viewport.scrollLeft = startScrollLeft - distance;
      event.preventDefault();
    }
  }, { signal: controller.signal, passive: false });

  window.addEventListener("pointerup", finishDrag, { signal: controller.signal });
  window.addEventListener("pointercancel", finishDrag, { signal: controller.signal });
  viewport.addEventListener("click", (event) => {
    if (!suppressClick) return;
    event.preventDefault();
    event.stopPropagation();
    suppressClick = false;
  }, true);

  function finishDrag(event: PointerEvent): void {
    if (event.pointerId !== pointerId) return;
    pointerId = undefined;
    viewport.classList.remove("is-dragging");
    if (didDrag) {
      normalizeCarouselPosition();
      suppressClick = true;
      window.setTimeout(() => { suppressClick = false; }, 0);
    }
  }

  function normalizeCarouselPosition(): void {
    const firstGroup = trackFirstGroup();
    const cycleWidth = firstGroup?.getBoundingClientRect().width ?? 0;
    if (cycleWidth <= 0) return;
    viewport.scrollLeft = ((viewport.scrollLeft % cycleWidth) + cycleWidth) % cycleWidth;
  }

  function trackFirstGroup(): HTMLElement | undefined {
    return viewport.querySelector<HTMLElement>(".home-history__group") ?? undefined;
  }

  function animateHistory(timestamp: number): void {
    const firstGroup = trackFirstGroup();
    if (lastFrameTime > 0 && !pointerIsDown() && !isTouching && !isHovered && !isFocused && firstGroup) {
      const cycleWidth = firstGroup.getBoundingClientRect().width;
      const photoCount = firstGroup.childElementCount;
      if (cycleWidth > viewport.clientWidth && photoCount > 1) {
        const durationSeconds = Math.max(18, photoCount * 2.8);
        const elapsedSeconds = Math.min((timestamp - lastFrameTime) / 1000, 0.05);
        viewport.scrollLeft += (cycleWidth / durationSeconds) * elapsedSeconds;
        if (viewport.scrollLeft >= cycleWidth) viewport.scrollLeft -= cycleWidth;
      }
    }
    lastFrameTime = timestamp;
    animationFrame = window.requestAnimationFrame(animateHistory);
  }

  function pointerIsDown(): boolean {
    return pointerId !== undefined;
  }

  animationFrame = window.requestAnimationFrame(animateHistory);

  window.setTimeout(() => {
    const parent = screen.parentElement;
    if (!parent) return;
    const observer = new MutationObserver(() => {
      if (screen.isConnected) return;
      controller.abort();
      window.cancelAnimationFrame(animationFrame);
      observer.disconnect();
    });
    observer.observe(parent, { childList: true });
  }, 0);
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
