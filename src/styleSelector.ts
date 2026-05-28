import { PHOTO_TEMPLATES } from "./editor/templates";
import type { PhotoTemplate } from "./types";

export const AI_STYLES = PHOTO_TEMPLATES;

type StyleSelectorOptions = {
  selectedStyleId: string;
  onSelect: (style: PhotoTemplate) => void;
};

export function createStyleSelector({ selectedStyleId, onSelect }: StyleSelectorOptions): HTMLElement {
  const carousel = document.createElement("div");
  carousel.className = "style-carousel";

  const previousButton = createNavButton("previous");
  const nextButton = createNavButton("next");

  const viewport = document.createElement("div");
  viewport.className = "style-carousel__viewport";
  viewport.setAttribute("aria-label", "Lista de estilos");
  viewport.tabIndex = 0;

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

  previousButton.addEventListener("click", () => scrollStyles(viewport, -1));
  nextButton.addEventListener("click", () => scrollStyles(viewport, 1));
  viewport.addEventListener("scroll", () => updateNavState(viewport, previousButton, nextButton), { passive: true });
  viewport.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;

    event.preventDefault();
    scrollStyles(viewport, event.key === "ArrowLeft" ? -1 : 1);
  });

  viewport.append(track);
  carousel.append(previousButton, viewport, nextButton);

  window.requestAnimationFrame(() => {
    const selectedCard = track.querySelector<HTMLElement>(".style-card.is-selected");
    selectedCard?.scrollIntoView({ block: "nearest", inline: "center" });
    updateNavState(viewport, previousButton, nextButton);
  });

  return carousel;
}

function createNavButton(direction: "previous" | "next"): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `style-carousel__nav style-carousel__nav--${direction}`;
  button.innerHTML = direction === "previous" ? "&#8592;" : "&#8594;";
  button.setAttribute("aria-label", direction === "previous" ? "Estilos anteriores" : "Proximos estilos");
  return button;
}

function scrollStyles(viewport: HTMLElement, direction: -1 | 1): void {
  const scrollAmount = Math.max(180, viewport.clientWidth * 0.85);
  viewport.scrollBy({ left: direction * scrollAmount, behavior: "smooth" });
}

function updateNavState(
  viewport: HTMLElement,
  previousButton: HTMLButtonElement,
  nextButton: HTMLButtonElement,
): void {
  const maxScroll = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
  previousButton.disabled = viewport.scrollLeft <= 1;
  nextButton.disabled = viewport.scrollLeft >= maxScroll - 1;
}
