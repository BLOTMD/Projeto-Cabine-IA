import type { AIStyle } from "./types";

export const AI_STYLES: AIStyle[] = [
  {
    id: "cyberpunk",
    title: "Cyberpunk",
    description: "Visual neon com cidade futurista e brilho intenso.",
    prompt: "Retrato cyberpunk com luzes neon, cidade futurista e alto contraste.",
  },
  {
    id: "gamer-poster",
    title: "Gamer Poster",
    description: "Cartaz gamer com energia de campeonato e cores fortes.",
    prompt: "Poster gamer cinematografico com composicao de esports e luz dramatica.",
  },
  {
    id: "astronaut",
    title: "Astronauta",
    description: "Retrato espacial com clima de explorador do futuro.",
    prompt: "Retrato de astronauta em traje espacial, fundo cosmico e acabamento premium.",
  },
  {
    id: "robot-tech",
    title: "Robô Tech",
    description: "Estilo tecnológico com detalhes robóticos e metalizados.",
    prompt: "Retrato high-tech com elementos roboticos, metal polido e luz fria.",
  },
  {
    id: "tech-hub-poster",
    title: "Poster Tech Hub",
    description: "Imagem de evento de tecnologia com visual de inovação.",
    prompt: "Poster de hub de tecnologia, evento moderno, tipografia editorial e glow sutil.",
  },
  {
    id: "light-anime",
    title: "Anime Leve",
    description: "Visual suave inspirado em anime, com cores claras.",
    prompt: "Retrato em estilo anime leve, cores suaves, linhas limpas e iluminacao gentil.",
  },
];

type StyleSelectorOptions = {
  selectedStyleId: string;
  onSelect: (style: AIStyle) => void;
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
    title.textContent = style.title;

    const description = document.createElement("span");
    description.textContent = style.description;

    button.append(marker, title, description);
    button.addEventListener("click", () => onSelect(style));
    grid.append(button);
  });

  return grid;
}
