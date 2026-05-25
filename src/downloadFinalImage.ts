const FINAL_IMAGE_FILENAME = "ska-tech-hub-foto.png";

export async function downloadFinalImage(imageDataUrl: string): Promise<void> {
  let objectUrl: string | undefined;

  try {
    const blob = await imageSourceToBlob(imageDataUrl);
    const file = new File([blob], FINAL_IMAGE_FILENAME, { type: blob.type || "image/png" });

    if (canShareFile(file)) {
      await navigator.share({
        files: [file],
        title: "Foto SKA Tech Hub",
        text: "Imagem gerada na Cabine IA.",
      });
      return;
    }

    const downloadUrl = URL.createObjectURL(blob);
    objectUrl = downloadUrl;
    triggerAnchorDownload(downloadUrl, FINAL_IMAGE_FILENAME);
  } catch {
    openImageFallback(imageDataUrl, objectUrl);
  } finally {
    const urlToRevoke = objectUrl;
    if (urlToRevoke) {
      window.setTimeout(() => URL.revokeObjectURL(urlToRevoke), 1000);
    }
  }
}

async function imageSourceToBlob(source: string): Promise<Blob> {
  if (source.startsWith("data:")) return dataUrlToBlob(source);
  if (source.startsWith("blob:") || source.startsWith("http://") || source.startsWith("https://")) {
    const response = await fetch(source);
    if (!response.ok) throw new Error("Nao foi possivel carregar a imagem final.");
    return response.blob();
  }

  throw new Error("Formato de imagem final nao suportado.");
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [metadata, data] = dataUrl.split(",");
  if (!metadata || !data) throw new Error("Data URL invalida.");

  const mime = metadata.match(/^data:([^;]+);base64$/)?.[1] ?? "image/png";
  const byteString = window.atob(data);
  const bytes = new Uint8Array(byteString.length);

  for (let index = 0; index < byteString.length; index += 1) {
    bytes[index] = byteString.charCodeAt(index);
  }

  return new Blob([bytes], { type: mime });
}

function canShareFile(file: File): boolean {
  return Boolean(
    typeof navigator.share === "function" &&
      typeof navigator.canShare === "function" &&
      navigator.canShare({
        files: [file],
      }),
  );
}

function triggerAnchorDownload(href: string, filename: string): void {
  const link = document.createElement("a");
  link.href = href;
  link.download = filename;
  link.rel = "noopener";
  document.body.append(link);
  link.click();
  link.remove();
}

function openImageFallback(imageDataUrl: string, objectUrl?: string): void {
  const fallbackUrl = objectUrl ?? imageDataUrl;
  const opened = window.open(fallbackUrl, "_blank", "noopener,noreferrer");

  if (!opened) {
    window.alert("Nao foi possivel baixar a imagem. Abra pelo QR Code ou tente novamente.");
  }
}
