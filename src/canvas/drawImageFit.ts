type DrawFitMode = "cover" | "contain";

type SourceSize = {
  width: number;
  height: number;
};

type TargetSize = {
  width: number;
  height: number;
};

export function drawImageFit(
  context: CanvasRenderingContext2D,
  image: CanvasImageSource,
  source: SourceSize,
  target: TargetSize,
  mode: DrawFitMode,
): void {
  const sourceRatio = source.width / source.height;
  const targetRatio = target.width / target.height;
  const shouldCropWidth = mode === "cover" ? sourceRatio > targetRatio : sourceRatio < targetRatio;

  if (shouldCropWidth) {
    const drawHeight = target.height;
    const drawWidth = drawHeight * sourceRatio;
    const dx = (target.width - drawWidth) / 2;
    context.drawImage(image, dx, 0, drawWidth, drawHeight);
    return;
  }

  const drawWidth = target.width;
  const drawHeight = drawWidth / sourceRatio;
  const dy = (target.height - drawHeight) / 2;
  context.drawImage(image, 0, dy, drawWidth, drawHeight);
}

export function drawVisibleVideoFrame(
  context: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  _frame: DOMRect,
  mirror: boolean,
): void {
  const sourceWidth = video.videoWidth;
  const sourceHeight = video.videoHeight;
  const targetWidth = context.canvas.width;
  const targetHeight = context.canvas.height;

  context.save();
  if (mirror) {
    context.translate(targetWidth, 0);
    context.scale(-1, 1);
  }
  context.drawImage(video, 0, 0, sourceWidth, sourceHeight, 0, 0, targetWidth, targetHeight);
  context.restore();
}
