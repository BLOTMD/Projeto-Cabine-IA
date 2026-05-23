export function stopMediaStream(stream?: MediaStream | null): void {
  stream?.getTracks().forEach((track) => track.stop());
}

export function clearElement(element: HTMLElement): void {
  element.replaceChildren();
}
