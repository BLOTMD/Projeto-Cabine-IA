const STORAGE_KEY = "cabine_ia_usage_counter_v1";

type UsageCounter = {
  fotosTiradas: number;
  chamadasApi: number;
  imagensGeradasComSucesso: number;
  errosApi: number;
};

type UsageCounterField = keyof UsageCounter;

const EMPTY_COUNTER: UsageCounter = {
  fotosTiradas: 0,
  chamadasApi: 0,
  imagensGeradasComSucesso: 0,
  errosApi: 0,
};

let panelRoot: HTMLElement | undefined;

export function mountDevUsageCounterPanel(): void {
  if (!import.meta.env.DEV || panelRoot) return;

  panelRoot = document.createElement("aside");
  panelRoot.className = "dev-usage-counter";
  panelRoot.setAttribute("aria-label", "Contador de uso em desenvolvimento");

  const title = document.createElement("strong");
  title.textContent = "DEV";

  const list = document.createElement("dl");
  list.className = "dev-usage-counter__list";

  panelRoot.append(title, list);
  document.body.classList.add("has-dev-usage-counter");
  document.body.append(panelRoot);
  renderCounterValues();
}

export function incrementDevUsageCounter(field: UsageCounterField): void {
  if (!import.meta.env.DEV) return;

  const counter = loadCounter();
  counter[field] += 1;
  saveCounter(counter);
  renderCounterValues();
}

function renderCounterValues(): void {
  if (!panelRoot) return;

  const list = panelRoot.querySelector<HTMLElement>(".dev-usage-counter__list");
  if (!list) return;

  const counter = loadCounter();
  list.replaceChildren(
    createCounterRow("Fotos", counter.fotosTiradas),
    createCounterRow("API", counter.chamadasApi),
    createCounterRow("OK", counter.imagensGeradasComSucesso),
    createCounterRow("Erros", counter.errosApi),
  );
}

function createCounterRow(label: string, value: number): DocumentFragment {
  const fragment = document.createDocumentFragment();

  const term = document.createElement("dt");
  term.textContent = label;

  const description = document.createElement("dd");
  description.textContent = String(value);

  fragment.append(term, description);
  return fragment;
}

function loadCounter(): UsageCounter {
  try {
    const rawValue = localStorage.getItem(STORAGE_KEY);
    if (!rawValue) return { ...EMPTY_COUNTER };

    const parsedValue = JSON.parse(rawValue) as Partial<UsageCounter>;
    const counter = normalizeCounter(parsedValue);
    saveCounter(counter);
    return counter;
  } catch {
    saveCounter(EMPTY_COUNTER);
    return { ...EMPTY_COUNTER };
  }
}

function normalizeCounter(value: Partial<UsageCounter>): UsageCounter {
  return {
    fotosTiradas: normalizeNumber(value.fotosTiradas),
    chamadasApi: normalizeNumber(value.chamadasApi),
    imagensGeradasComSucesso: normalizeNumber(value.imagensGeradasComSucesso),
    errosApi: normalizeNumber(value.errosApi),
  };
}

function normalizeNumber(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0;
}

function saveCounter(counter: UsageCounter): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(counter));
  } catch {
    // localStorage can be unavailable in restricted browser contexts.
  }
}
