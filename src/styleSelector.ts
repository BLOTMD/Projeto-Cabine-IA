import { PHOTO_TEMPLATES } from "./editor/templates";
import type { PhotoTemplate } from "./types";

export const AI_STYLES = PHOTO_TEMPLATES;

type StyleSelectorOptions = {
  selectedStyleId: string;
  onSelect: (style: PhotoTemplate) => void;
};

export function createStyleSelector({ selectedStyleId, onSelect }: StyleSelectorOptions): HTMLElement {
  const grid = document.createElement("div");
  grid.className = "style-grid";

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
    grid.append(button);
  });

  return grid;
}
