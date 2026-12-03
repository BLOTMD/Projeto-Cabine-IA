import { PHOTO_TEMPLATES } from "./editor/templates";
import type { PhotoTemplate } from "./types";

export const AI_STYLES = PHOTO_TEMPLATES;

type StyleSelectorOptions = {
  selectedStyleId: string;
  onSelect: (style: PhotoTemplate) => void;
  onRandomAnime: () => void;
};

export function createStyleSelector({ selectedStyleId, onSelect, onRandomAnime }: StyleSelectorOptions): HTMLElement {
  const carousel = document.createElement("div");
  carousel.className = "style-carousel";

  const viewport = document.createElement("div");
  viewport.className = "style-carousel__viewport";
  viewport.setAttribute("aria-label", "Lista de estilos. Arraste para os lados para explorar e toque em um estilo para selecionar.");
  viewport.tabIndex = 0;
  viewport.setAttribute("role", "region");

  const track = document.createElement("div");
  track.className = "style-carousel__track";

  AI_STYLES.forEach((style) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `style-card${style.id === selectedStyleId ? " is-selected" : ""}`;
    button.setAttribute("aria-pressed", String(style.id === selectedStyleId));

    const marker = document.createElement("span");
    marker.className = "style-card__marker";
    marker.setAttribute("aria-hidden", "true");

    const title = document.createElement("strong");
    title.textContent = style.name;

    const description = document.createElement("span");
    description.textContent = style.description;

    button.append(marker, title, description);
    button.addEventListener("click", () => onSelect(style));
    track.append(button);
  });

  const randomAnimeButton = document.createElement("button");
  randomAnimeButton.type = "button";
  randomAnimeButton.className = "style-card style-card--random-anime";
  randomAnimeButton.setAttribute("aria-label", "Gerar um prompt aleatorio inspirado em um universo de anime");

  const randomAnimeMarker = document.createElement("span");
  randomAnimeMarker.className = "style-card__marker";
  randomAnimeMarker.setAttribute("aria-hidden", "true");

  const randomAnimeTitle = document.createElement("strong");
  randomAnimeTitle.textContent = "Anime aleatório";

  const randomAnimeDescription = document.createElement("span");
  randomAnimeDescription.textContent = "Sorteie um universo de anime famoso a cada toque.";

  randomAnimeButton.append(randomAnimeMarker, randomAnimeTitle, randomAnimeDescription);
  randomAnimeButton.addEventListener("click", onRandomAnime);
  track.append(randomAnimeButton);

  let dragStartX = 0;
  let dragStartScroll = 0;
  let dragged = false;
  let suppressClick = false;

  // Touch uses native horizontal scrolling; this adds the same grab-to-scroll
  // interaction for mouse users without interfering with taps on cards.
  viewport.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    dragStartX = event.clientX;
    dragStartScroll = viewport.scrollLeft;
    dragged = false;
    viewport.classList.add("is-dragging");
    viewport.setPointerCapture(event.pointerId);
  });
  viewport.addEventListener("pointermove", (event) => {
    if (!viewport.hasPointerCapture(event.pointerId)) return;
    const distance = event.clientX - dragStartX;
    if (Math.abs(distance) > 5) dragged = true;
    if (dragged) viewport.scrollLeft = dragStartScroll - distance;
  });
  const finishDrag = (event: PointerEvent) => {
    if (!viewport.hasPointerCapture(event.pointerId)) return;
    viewport.releasePointerCapture(event.pointerId);
    viewport.classList.remove("is-dragging");
    if (dragged) {
      suppressClick = true;
      window.setTimeout(() => { suppressClick = false; }, 0);
    }
  };
  viewport.addEventListener("pointerup", finishDrag);
  viewport.addEventListener("pointercancel", finishDrag);
  viewport.addEventListener("click", (event) => {
    if (!suppressClick) return;
    event.preventDefault();
    event.stopPropagation();
    suppressClick = false;
  }, true);
  viewport.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;

    event.preventDefault();
    const direction = event.key === "ArrowLeft" ? -1 : 1;
    viewport.scrollBy({ left: direction * Math.max(180, viewport.clientWidth * 0.85), behavior: "smooth" });
  });

  viewport.append(track);
  const hint = document.createElement("p");
  hint.className = "style-carousel__hint";
  hint.textContent = "Arraste para o lado para ver mais estilos · Toque para selecionar";
  carousel.append(viewport, hint);

  window.requestAnimationFrame(() => {
    const selectedCard = track.querySelector<HTMLElement>(".style-card.is-selected");
    selectedCard?.scrollIntoView({ block: "nearest", inline: "center" });
  });

  return carousel;
}

