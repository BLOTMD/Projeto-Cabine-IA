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
  screen.append(hero);
  return screen;
}
