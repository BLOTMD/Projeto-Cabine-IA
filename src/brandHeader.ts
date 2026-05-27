type BrandHeaderOptions = {
  small?: boolean;
};

export function renderBrandHeader({ small = false }: BrandHeaderOptions = {}): HTMLElement {
  const brand = document.createElement("div");
  brand.className = `brand-header${small ? " brand-header--small" : ""}`;

  const logo = document.createElement("img");
  logo.className = `brand-logo${small ? " brand-logo--small" : ""}`;
  logo.src = `${import.meta.env.BASE_URL}images/ska-tech-hub-logo.png`;
  logo.alt = "Logo SKA Tech Hub";
  logo.loading = "eager";

  const title = document.createElement("span");
  title.className = "brand-title";
  title.setAttribute("aria-label", "SKA Tech Hub");

  const ska = document.createElement("span");
  ska.className = "brand-title__ska";
  ska.textContent = "SKA";

  const tech = document.createElement("span");
  tech.className = "brand-title__tech";
  tech.textContent = "TECH";

  const hub = document.createElement("span");
  hub.className = "brand-title__hub";
  hub.textContent = "hub";

  const arrows = document.createElement("span");
  arrows.className = "brand-title__arrows";
  arrows.setAttribute("aria-hidden", "true");
  arrows.textContent = "»";

  title.append(ska, tech, hub, arrows);

  logo.addEventListener("error", () => {
    logo.remove();
  });

  brand.append(logo, title);
  return brand;
}
