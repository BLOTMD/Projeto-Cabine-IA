import { renderBrandHeader } from "./brandHeader";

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
      <span class="event-pill">Experiencia com IA</span>
      <h1>Cabine IA</h1>
      <p>Tire uma foto, escolha um estilo e receba uma imagem transformada por IA.</p>
    </div>
    <div class="home-visual" aria-hidden="true">
      <div class="home-visual__frame"></div>
      <div class="home-visual__scan"></div>
    </div>
  `;

  hero.querySelector(".home-hero__content")?.prepend(renderBrandHeader());

  const actions = document.createElement("div");
  actions.className = "home-actions";

  const startButton = document.createElement("button");
  startButton.type = "button";
  startButton.className = "button button--primary";
  startButton.textContent = "Começar";
  startButton.addEventListener("click", onStart);

  const howButton = document.createElement("button");
  howButton.type = "button";
  howButton.className = "button button--ghost";
  howButton.textContent = "Como funciona";
  howButton.addEventListener("click", () => {
    document.querySelector("#como-funciona")?.scrollIntoView({ behavior: "smooth", block: "center" });
  });

  actions.append(startButton, howButton);

  const info = document.createElement("section");
  info.id = "como-funciona";
  info.className = "steps-panel";
  info.innerHTML = `
    <div>
      <span>1</span>
      <strong>Enquadre</strong>
      <p>Olhe para a câmera e tire sua foto.</p>
    </div>
    <div>
      <span>2</span>
      <strong>Escolha</strong>
      <p>Selecione um estilo de transformação.</p>
    </div>
    <div>
      <span>3</span>
      <strong>Baixe</strong>
      <p>Use o QR Code para salvar o resultado.</p>
    </div>
  `;

  const privacy = document.createElement("p");
  privacy.className = "privacy-note privacy-note--home";
  privacy.textContent =
    "Ao continuar, você autoriza o uso da sua foto apenas para gerar sua imagem nesta cabine.";

  hero.append(actions, privacy);
  screen.append(hero, info);
  return screen;
}
