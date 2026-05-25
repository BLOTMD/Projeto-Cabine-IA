import type { PhotoTemplate } from "../types";

export function buildCanvasFilter(template: PhotoTemplate): string {
  const filter = template.filter;
  return [
    `grayscale(${filter.grayscale ?? 0})`,
    `contrast(${filter.contrast ?? 1})`,
    `saturate(${filter.saturation ?? 1})`,
    `brightness(${filter.brightness ?? 1})`,
  ].join(" ");
}

export function applyVignette(context: CanvasRenderingContext2D, width: number, height: number, strength = 0.35): void {
  if (strength <= 0) return;

  const gradient = context.createRadialGradient(
    width / 2,
    height / 2,
    Math.min(width, height) * 0.2,
    width / 2,
    height / 2,
    Math.max(width, height) * 0.58,
  );
  gradient.addColorStop(0, "rgba(0, 0, 0, 0)");
  gradient.addColorStop(1, `rgba(0, 0, 0, ${Math.min(strength, 0.75)})`);

  context.save();
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);
  context.restore();
}

export function applyFakeNeonGlow(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  color: string,
): void {
  context.save();
  context.globalCompositeOperation = "screen";
  context.strokeStyle = color;
  context.lineWidth = 5;
  context.shadowColor = color;
  context.shadowBlur = 34;

  for (let index = 0; index < 5; index += 1) {
    const offset = 54 + index * 34;
    context.beginPath();
    context.moveTo(offset, 0);
    context.lineTo(width, height - offset);
    context.stroke();
  }

  context.restore();
}
