import QRCode from "qrcode";
import { isLoopbackHost, isPrivateNetworkHost } from "../config/api";

export function createQRCode(targetUrl: string): HTMLElement {
  if (!isPublicImageUrl(targetUrl)) {
    throw new Error("QR Code requer uma URL publica da rede local.");
  }

  const wrapper = document.createElement("div");
  wrapper.className = "qr-card";
  wrapper.setAttribute("aria-label", "Codigo QR para baixar a imagem");

  const canvas = document.createElement("canvas");
  canvas.className = "qr-canvas";
  canvas.setAttribute("aria-label", "QR Code gerado para a imagem final");

  const label = document.createElement("p");
  label.textContent = "Escaneie para salvar";

  const hint = document.createElement("small");
  hint.textContent = targetUrl;

  wrapper.append(canvas, label, hint);

  void QRCode.toCanvas(canvas, targetUrl, { margin: 4, width: 300, errorCorrectionLevel: "Q" }).catch(() => {
    wrapper.replaceChildren(createQrWarning("QR Code nao gerado."));
  });

  return wrapper;
}

export function createQrWarning(message: string): HTMLElement {
  const warning = document.createElement("p");
  warning.className = "qr-warning";
  warning.textContent = message;
  return warning;
}

export function isPublicImageUrl(value: string): boolean {
  try {
    const url = new URL(value);
    const frontendUrl = new URL(window.location.href);
    const frontendIsPublicHttps =
      frontendUrl.protocol === "https:" && !isLoopbackHost(frontendUrl.hostname);

    if (isLoopbackHost(url.hostname)) return false;
    if (frontendIsPublicHttps && (url.protocol !== "https:" || isPrivateNetworkHost(url.hostname))) {
      return false;
    }

    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      (
        url.pathname.toLowerCase().endsWith(".png") ||
        url.pathname.toLowerCase().startsWith("/download/") ||
        url.pathname.toLowerCase().startsWith("/photo/")
      )
    );
  } catch {
    return false;
  }
}
