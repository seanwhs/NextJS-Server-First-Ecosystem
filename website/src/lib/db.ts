// IndexedDB wrapper for the Content Studio (Dynamic Content Uploader & Library).
// User-added items (books, docs, comics, videos, slides, guides, stories) persist
// here; manifest export/import moves them between browsers and machines.
export type StudioItem = {
  id: string;
  type: 'book' | 'doc' | 'comic' | 'video' | 'slide' | 'guide' | 'story';
  title: string;
  description: string;
  source: 'blob' | 'url' | 'text';
  blob?: Blob;
  blobMime?: string;
  url?: string;
  text?: string;
  createdAt: number;
};

const DB_NAME = 'dfx-studio';
const STORE = 'items';
const VERSION = 1;

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error('IndexedDB open failed'));
    });
  }
  return dbPromise;
}

function tx<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const transaction = db.transaction(STORE, mode);
        const request = run(transaction.objectStore(STORE));
        request.onsuccess = () => resolve(request.result as T);
        request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'));
      }),
  );
}

export async function listItems(): Promise<StudioItem[]> {
  const items = await tx<StudioItem[]>('readonly', (store) => store.getAll());
  return items.sort((a, b) => b.createdAt - a.createdAt);
}

export async function addItem(item: Omit<StudioItem, 'id' | 'createdAt'>): Promise<StudioItem> {
  const full: StudioItem = { ...item, id: crypto.randomUUID(), createdAt: Date.now() };
  await tx('readwrite', (store) => store.put(full));
  return full;
}

export async function deleteItem(id: string): Promise<void> {
  await tx('readwrite', (store) => store.delete(id));
}

export async function clearItems(): Promise<void> {
  await tx('readwrite', (store) => store.clear());
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('Blob read failed'));
    reader.readAsDataURL(blob);
  });
}

function base64ToBlob(dataUrl: string): Blob {
  const [meta, data] = dataUrl.split(',');
  const mime = meta.match(/data:([^;]+)/)?.[1] ?? 'application/octet-stream';
  const binary = atob(data);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

export type StudioManifest = {
  kind: 'dfx-studio-manifest';
  exportedAt: string;
  items: Array<Omit<StudioItem, 'blob'> & { blobBase64?: string }>;
};

export async function exportManifest(): Promise<string> {
  const items = await listItems();
  const payload: StudioManifest = {
    kind: 'dfx-studio-manifest',
    exportedAt: new Date().toISOString(),
    items: [],
  };
  for (const { blob, ...rest } of items) {
    payload.items.push(blob ? { ...rest, blobBase64: await blobToBase64(blob) } : rest);
  }
  return JSON.stringify(payload);
}

export async function importManifest(json: string): Promise<number> {
  const parsed = JSON.parse(json) as StudioManifest;
  if (parsed.kind !== 'dfx-studio-manifest' || !Array.isArray(parsed.items)) {
    throw new Error('Not a valid dfx-studio-manifest export.');
  }
  for (const entry of parsed.items) {
    const { blobBase64, ...rest } = entry;
    const item: StudioItem = { ...rest, createdAt: rest.createdAt ?? Date.now() };
    if (blobBase64) item.blob = base64ToBlob(blobBase64);
    await tx('readwrite', (store) => store.put(item));
  }
  return parsed.items.length;
}
