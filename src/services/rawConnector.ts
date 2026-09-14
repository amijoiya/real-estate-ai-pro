/**
 * RAW connector abstraction.
 *
 * The demo connector only reads file metadata and generates a preview URL from
 * the browser. A production connector (libraw / dcraw-wasm / a server-side
 * worker) can be registered here without any UI change.
 */

export const RAW_EXTENSIONS = ["dng", "cr2", "cr3", "nef", "arw", "raf", "orf", "rw2"] as const;
export const STANDARD_EXTENSIONS = ["jpg", "jpeg", "png", "tif", "tiff", "webp"] as const;

export function extensionOf(name: string): string {
  return name.split(".").pop()?.toLowerCase() ?? "";
}

export function isRawFile(name: string): boolean {
  return (RAW_EXTENSIONS as readonly string[]).includes(extensionOf(name));
}

export function isSupportedFile(name: string): boolean {
  const ext = extensionOf(name);
  return (
    (RAW_EXTENSIONS as readonly string[]).includes(ext) ||
    (STANDARD_EXTENSIONS as readonly string[]).includes(ext)
  );
}

export interface DecodedPreview {
  previewUrl: string;
  width: number;
  height: number;
  decoder: string;
  note?: string;
}

export interface RawConnector {
  id: string;
  label: string;
  decodePreview(file: File): Promise<DecodedPreview>;
}

/** Demo connector — no real RAW decoding, uses an embedded preview placeholder. */
const demoRawConnector: RawConnector = {
  id: "demo",
  label: "Demo RAW connector",
  async decodePreview(file: File): Promise<DecodedPreview> {
    if (!isRawFile(file.name)) {
      const previewUrl = URL.createObjectURL(file);
      return { previewUrl, width: 1600, height: 1067, decoder: "browser" };
    }
    return {
      previewUrl: "",
      width: 6000,
      height: 4000,
      decoder: "demo-stub",
      note: "RAW decoding runs server-side in production. A placeholder preview is shown in demo mode.",
    };
  },
};

const connectors = new Map<string, RawConnector>([[demoRawConnector.id, demoRawConnector]]);
let activeConnectorId = demoRawConnector.id;

export function registerRawConnector(connector: RawConnector) {
  connectors.set(connector.id, connector);
}

export function useRawConnector(id: string) {
  if (connectors.has(id)) activeConnectorId = id;
}

export function rawConnector(): RawConnector {
  return connectors.get(activeConnectorId) ?? demoRawConnector;
}
