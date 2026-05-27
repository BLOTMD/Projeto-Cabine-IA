export async function downloadFinalImage(imageUrlOrData: string): Promise<void> {
  const imageSource = imageUrlOrData.trim();

  if (!imageSource) {
    throw new Error("Nenhuma imagem final disponível para download.");
  }

  let objectUrl: string | undefined;

  try {
    const blob = await imageSourceToBlob(imageSource);
    objectUrl = URL.createObjectURL(blob);
    triggerAnchorDownload(objectUrl, createFinalImageFilename());
  } catch (error) {
    if (error instanceof Error && error.message === "Nenhuma imagem final disponível para download.") {
      throw error;
    }

    throw new Error("Não foi possível baixar a imagem.");
  } finally {
    const urlToRevoke = objectUrl;
    if (urlToRevoke) {
      window.setTimeout(() => URL.revokeObjectURL(urlToRevoke), 1000);
    }
  }
}

async function imageSourceToBlob(source: string): Promise<Blob> {
  if (source.startsWith("data:")) return dataUrlToBlob(source);

  const response = await fetch(resolveImageFetchUrl(source));
  if (!response.ok) throw new Error("Não foi possível carregar a imagem final.");

  return response.blob();
}

function resolveImageFetchUrl(source: string): string {
  if (source.startsWith("blob:")) return source;

  const url = new URL(source, window.location.href);
  const pathWithoutTrailingSlash = url.pathname.replace(/\/+$/, "");

  if (/^\/download\/[^/]+\.png$/i.test(pathWithoutTrailingSlash)) {
    url.pathname = `${pathWithoutTrailingSlash}/file`;
  }

  return url.toString();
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

function createFinalImageFilename(date = new Date()): string {
  const parts = [
    date.getFullYear(),
    padDatePart(date.getMonth() + 1),
    padDatePart(date.getDate()),
    padDatePart(date.getHours()),
    padDatePart(date.getMinutes()),
    padDatePart(date.getSeconds()),
  ];

  return `cabine-ia-${parts[0]}-${parts[1]}-${parts[2]}-${parts[3]}-${parts[4]}-${parts[5]}.png`;
}

function padDatePart(value: number): string {
  return String(value).padStart(2, "0");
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
