const DB_NAME = "fotos-de-ia-image-store";
const DB_VERSION = 1;
const STORE_NAME = "images";
const DEFAULT_MAX_AGE_HOURS = 24;
const MAX_IMAGE_COUNT = 10;

type StoredImageRecord = {
  id: string;
  blob: Blob;
  createdAt: number;
};

export async function saveImageBlob(blob: Blob): Promise<string> {
  const id = createImageId();
  const database = await openDatabase();

  await runImageTransaction(database, "readwrite", (store) => {
    store.put({
      id,
      blob,
      createdAt: Date.now(),
    } satisfies StoredImageRecord);
  });

  await cleanupOldImages();
  return id;
}

export async function saveDataUrlAsBlob(dataUrl: string): Promise<string> {
  return saveImageBlob(dataUrlToBlob(dataUrl));
}

export async function getImageBlob(id: string): Promise<Blob | null> {
  const database = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readonly");
    const request = transaction.objectStore(STORE_NAME).get(id);

    request.onsuccess = () => {
      const record = request.result as StoredImageRecord | undefined;
      resolve(record?.blob ?? null);
    };
    request.onerror = () => reject(request.error ?? new Error("Nao foi possivel carregar a imagem salva."));
  });
}

export async function getImageObjectUrl(id: string): Promise<string | null> {
  const blob = await getImageBlob(id);
  return blob ? URL.createObjectURL(blob) : null;
}

export async function deleteImage(id: string): Promise<void> {
  const database = await openDatabase();

  await runImageTransaction(database, "readwrite", (store) => {
    store.delete(id);
  });
}

export async function cleanupOldImages(maxAgeHours = DEFAULT_MAX_AGE_HOURS): Promise<void> {
  const database = await openDatabase();
  const records = await getAllImageRecords(database);
  const cutoff = Date.now() - maxAgeHours * 60 * 60 * 1000;
  const recordsToDelete = new Set<string>();

  for (const record of records) {
    if (record.createdAt < cutoff) recordsToDelete.add(record.id);
  }

  const newestFirst = [...records].sort((left, right) => right.createdAt - left.createdAt);
  for (const record of newestFirst.slice(MAX_IMAGE_COUNT)) {
    recordsToDelete.add(record.id);
  }

  await Promise.all([...recordsToDelete].map((id) => deleteImage(id)));
}

export async function imageSourceToBlob(source: string): Promise<Blob> {
  if (source.startsWith("data:")) return dataUrlToBlob(source);

  if (source.startsWith("blob:") || source.startsWith("http://") || source.startsWith("https://")) {
    const response = await fetch(source);
    if (!response.ok) throw new Error("Nao foi possivel carregar a imagem.");
    return response.blob();
  }

  throw new Error("Formato de imagem nao suportado para armazenamento.");
}

export function dataUrlToBlob(dataUrl: string): Blob {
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

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("Nao foi possivel preparar a imagem."));
    reader.readAsDataURL(blob);
  });
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        const store = database.createObjectStore(STORE_NAME, { keyPath: "id" });
        store.createIndex("createdAt", "createdAt");
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("IndexedDB nao esta disponivel."));
  });
}

function runImageTransaction(
  database: IDBDatabase,
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, mode);
    operation(transaction.objectStore(STORE_NAME));

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("Falha ao salvar imagem."));
    transaction.onabort = () => reject(transaction.error ?? new Error("Operacao de imagem cancelada."));
  });
}

function getAllImageRecords(database: IDBDatabase): Promise<StoredImageRecord[]> {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readonly");
    const request = transaction.objectStore(STORE_NAME).getAll();

    request.onsuccess = () => resolve(request.result as StoredImageRecord[]);
    request.onerror = () => reject(request.error ?? new Error("Nao foi possivel listar imagens salvas."));
  });
}

function createImageId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `image-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
