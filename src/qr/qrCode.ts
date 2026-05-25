import QRCode from "qrcode";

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

  void QRCode.toCanvas(canvas, targetUrl, { margin: 1, width: 250, errorCorrectionLevel: "M" }).catch(() => {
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
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      !["localhost", "127.0.0.1", "::1"].includes(url.hostname) &&
      (url.pathname.toLowerCase().endsWith(".png") || url.pathname.toLowerCase().startsWith("/download/"))
    );
  } catch {
    return false;
  }
}
