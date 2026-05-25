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
  title.textContent = "SKA Tech Hub";

  logo.addEventListener("error", () => {
    logo.remove();
    title.classList.add("is-visible");
  });

  brand.append(logo, title);
  return brand;
}
