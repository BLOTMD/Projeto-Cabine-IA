export function createQRCodePlaceholder(targetUrl: string): HTMLElement {
  const wrapper = document.createElement("div");
  wrapper.className = "qr-card";
  wrapper.setAttribute("aria-label", "Código QR para baixar a imagem");

  const qr = document.createElement("div");
  qr.className = "qr-placeholder";
  qr.innerHTML = Array.from({ length: 49 }, (_, index) => {
    const isDark =
      (index < 14 && index % 7 < 2) ||
      (index > 34 && index % 7 > 4) ||
      index % 8 === 0 ||
      index % 11 === 0;

    return `<span class="${isDark ? "is-dark" : ""}"></span>`;
  }).join("");

  const label = document.createElement("p");
  label.textContent = "Escaneie para baixar";

  const hint = document.createElement("small");
  hint.textContent = targetUrl;

  wrapper.append(qr, label, hint);
  return wrapper;
}
