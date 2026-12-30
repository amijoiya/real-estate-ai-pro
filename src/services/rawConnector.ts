/**
 * RAW connector abstraction.
 *
 * Standard images use browser previews. RAW previews are decoded by the local
 * Python backend, while the original RAW file remains available for processing.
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

const localPythonConnector: RawConnector = {
  id: "local-python",
  label: "Local Python RAW decoder",
  async decodePreview(file: File): Promise<DecodedPreview> {
    if (!isRawFile(file.name)) {
      const previewUrl = URL.createObjectURL(file);
      return { previewUrl, width: 1600, height: 1067, decoder: "browser" };
    }

    const formData = new FormData();
    formData.append("file", file, file.name);

    let response: Response;
    try {
      response = await fetch("http://127.0.0.1:8000/api/raw-preview", {
        method: "POST",
        body: formData,
      });
    } catch {
      throw new Error(
        "Could not reach the local Python RAW preview service. Start the backend and try again.",
      );
    }

    if (!response.ok) {
      const body = await response.text();
      let detail = body;
      try {
        const payload: unknown = JSON.parse(body);
        if (
          typeof payload === "object" &&
          payload !== null &&
          "detail" in payload &&
          typeof payload.detail === "string"
        ) {
          detail = payload.detail;
        }
      } catch {
        // Keep the response body when the backend does not return JSON.
      }
      throw new Error(detail || `RAW preview failed (${response.status}).`);
    }

    if (!response.headers.get("content-type")?.toLowerCase().startsWith("image/jpeg")) {
      throw new Error("The Python backend did not return a JPEG RAW preview.");
    }

    const width = Number(response.headers.get("X-Pixora-Width"));
    const height = Number(response.headers.get("X-Pixora-Height"));
    if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) {
      throw new Error("The Python backend returned invalid RAW preview dimensions.");
    }

    const previewBlob = await response.blob();
    if (!previewBlob.size) {
      throw new Error("The Python backend returned an empty RAW preview.");
    }

    return {
      previewUrl: URL.createObjectURL(previewBlob),
      width,
      height,
      decoder: "local-python-rawpy",
    };
  },
};

const connectors = new Map<string, RawConnector>([[localPythonConnector.id, localPythonConnector]]);
let activeConnectorId = localPythonConnector.id;

export function registerRawConnector(connector: RawConnector) {
  connectors.set(connector.id, connector);
}

export function useRawConnector(id: string) {
  if (connectors.has(id)) activeConnectorId = id;
}

export function rawConnector(): RawConnector {
  return connectors.get(activeConnectorId) ?? localPythonConnector;
}
