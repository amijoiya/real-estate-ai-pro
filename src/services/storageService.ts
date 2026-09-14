/**
 * Storage abstraction. The demo driver keeps object URLs in memory; an
 * S3-compatible driver (Cloudflare R2) implements the same interface and is
 * registered in place of it.
 */

export interface StoredObject {
  key: string;
  url: string;
  bytes: number;
  contentType: string;
}

export interface StorageDriver {
  id: string;
  label: string;
  put(key: string, file: File, onProgress?: (pct: number) => void): Promise<StoredObject>;
  remove(key: string): Promise<void>;
}

const demoDriver: StorageDriver = {
  id: "demo-memory",
  label: "Demo (in-browser)",
  async put(key, file, onProgress) {
    // Simulated chunked upload so the UI exercises real progress states.
    for (let pct = 0; pct <= 100; pct += 10) {
      onProgress?.(pct);
      await new Promise((r) => setTimeout(r, 60 + Math.random() * 90));
    }
    return {
      key,
      url: URL.createObjectURL(file),
      bytes: file.size,
      contentType: file.type || "application/octet-stream",
    };
  },
  async remove() {
    /* no-op in demo mode */
  },
};

const drivers = new Map<string, StorageDriver>([[demoDriver.id, demoDriver]]);
let activeDriverId = demoDriver.id;

export function registerStorageDriver(driver: StorageDriver) {
  drivers.set(driver.id, driver);
}

export function useStorageDriver(id: string) {
  if (drivers.has(id)) activeDriverId = id;
}

export function storage(): StorageDriver {
  return drivers.get(activeDriverId) ?? demoDriver;
}

export const STORAGE_BUCKET_LAYOUT = {
  originals: "originals/{projectId}/{imageId}.{ext}",
  edited: "edited/{projectId}/{imageId}.jpg",
  raw: "raw/{projectId}/{imageId}.{ext}",
  thumbs: "thumbs/{projectId}/{imageId}.webp",
};
