/**
 * AI processing service layer.
 *
 * Every AI action in the product goes through this module. The shipped
 * implementation is `demoProvider` — a clearly labelled simulation that renders
 * results with CSS/canvas filters and timed jobs. Swapping in a real model is a
 * single `registerProvider` + `useProvider` call; no UI code changes.
 */
import type { EditSettings, ToolId } from "./types";
import { isRawFile } from "./rawConnector";

export interface RenderResult {
  /** CSS filter applied to the preview canvas. */
  filter: string;
  /** Optional colour overlay (sky / dusk simulation). */
  overlay?: string | undefined;
  overlayOpacity?: number | undefined;
  /** Optional full replacement image (staging / twilight demo assets). */
  replacementSrc?: string | undefined;
  /** Actual processed image returned by a live provider. */
  editedSrc?: string | undefined;
  note: string;
}

export interface ProcessRequest {
  imageId: string;
  fileName: string;
  src: string;
  rawSrc?: string | undefined;
  tool: ToolId;
  settings: EditSettings;
  /** Demo-only hints so the simulation can swap in matching sample assets. */
  assets?: { twilight?: string; staged?: string };
}

export interface AiProvider {
  id: string;
  label: string;
  mode: "demo" | "live";
  /** Average latency per image, in ms — drives the queue simulation. */
  latency: number;
  process(req: ProcessRequest): Promise<RenderResult>;
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

function baseFilter(s: EditSettings, strength: number) {
  const brightness = 1 + (s.exposure / 100) * 0.5 + strength * 0.08;
  const contrast = 1 + (s.contrast / 100) * 0.5 + strength * 0.12;
  const saturate = 1 + (s.saturation / 100) * 0.6 + strength * 0.18;
  const sepia = clamp((s.warmth / 100) * 0.35, 0, 0.4);
  return `brightness(${brightness.toFixed(3)}) contrast(${contrast.toFixed(3)}) saturate(${saturate.toFixed(3)}) sepia(${sepia.toFixed(3)})`;
}

const SKY_OVERLAYS: Record<string, string> = {
  "clear-blue": "linear-gradient(180deg, #4c9dff 0%, rgba(191,224,255,0) 55%)",
  sunset: "linear-gradient(180deg, #ff6a3d 0%, rgba(255,208,138,0) 60%)",
  "golden-hour": "linear-gradient(180deg, #ffa93f 0%, rgba(255,224,163,0) 62%)",
  twilight: "linear-gradient(180deg, #3a2a6b 0%, #ff7d84 35%, rgba(255,125,132,0) 65%)",
  dawn: "linear-gradient(180deg, #8a7ad1 0%, rgba(255,194,180,0) 60%)",
};

export const demoProvider: AiProvider = {
  id: "demo",
  label: "Demo Processor (simulated)",
  mode: "demo",
  latency: 1400,
  async process(req) {
    const strength = req.settings.intensity / 100;
    const s = req.settings;
    switch (req.tool) {
      case "auto-enhance":
        return { filter: baseFilter(s, strength), note: "Auto tone, colour and clarity pass." };
      case "hdr":
        return {
          filter: `${baseFilter(s, strength * 1.2)} drop-shadow(0 0 0 transparent)`,
          note: "Simulated highlight/shadow recovery.",
        };
      case "exposure":
        return { filter: baseFilter(s, 0), note: "Manual exposure and colour." };
      case "lens-correction":
        return { filter: baseFilter(s, strength * 0.3), note: "Verticals straightened." };
      case "sky-replacement":
        return {
          filter: baseFilter(s, strength * 0.5),
          overlay: SKY_OVERLAYS[s.sky],
          overlayOpacity: 0.35 + strength * 0.45,
          note: `Sky replaced with “${s.sky}”.`,
        };
      case "twilight":
        return {
          filter: `brightness(${(0.85 - strength * 0.15).toFixed(2)}) contrast(1.2) saturate(1.25) sepia(${(s.duskWarmth / 400).toFixed(3)})`,
          overlay: SKY_OVERLAYS["twilight"],
          overlayOpacity: 0.35 + (s.duskWarmth / 100) * 0.4,
          replacementSrc: req.assets?.twilight,
          note: "Day converted to dusk with window glow.",
        };
      case "virtual-staging":
        return {
          filter: baseFilter(s, strength * 0.4),
          replacementSrc: req.assets?.staged,
          note: `${s.room} staged in ${s.style} style.`,
        };
      case "object-removal":
        return { filter: baseFilter(s, strength * 0.5), note: "Clutter and reflections removed." };
      case "tv-replacement":
        return { filter: baseFilter(s, strength * 0.4), note: "Screen content replaced." };
      case "privacy-blur":
        return {
          filter: `${baseFilter(s, strength * 0.2)} blur(0px)`,
          note: "Plates and faces blurred.",
        };
      default:
        return { filter: "none", note: "No change." };
    }
  },
};

/** Real local Python image enhancement provider. */
export const localPythonProvider: AiProvider = {
  id: "local-python",
  label: "Local Python Image Processor",
  mode: "live",
  latency: 1200,
  async process(req) {
    if (req.tool !== "auto-enhance") {
      throw new Error("Local Python currently supports Auto Enhance only.");
    }

    const raw = isRawFile(req.fileName);
    const sourceUrl = raw ? req.rawSrc : req.src;
    if (!sourceUrl) {
      throw new Error(
        "The original RAW file is unavailable. Upload this RAW image again before enhancing it.",
      );
    }

    const originalResponse = await fetch(sourceUrl);

    if (!originalResponse.ok) {
      throw new Error("Could not read the original image.");
    }

    const originalBlob = await originalResponse.blob();
    const formData = new FormData();

    formData.append("file", originalBlob, req.fileName);

    const response = await fetch("http://127.0.0.1:8000/api/enhance", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`Python backend error (${response.status}): ${errorBody}`);
    }

    const processedBlob = await response.blob();

    if (!processedBlob.type.startsWith("image/")) {
      throw new Error("Python backend did not return a valid image.");
    }

    return {
      filter: "none",
      editedSrc: URL.createObjectURL(processedBlob),
      note: "Successfully enhanced using the local Python image processor.",
    };
  },
};

/** Placeholder entries so the admin panel can demonstrate provider swapping. */
export const providerCatalogue: AiProvider[] = [
  demoProvider,
  localPythonProvider,
  {
    id: "provider-a",
    label: "Provider A (not connected)",
    mode: "live",
    latency: 2600,
    async process() {
      throw new Error("Provider A is not connected. Add credentials to enable it.");
    },
  },
  {
    id: "provider-b",
    label: "Provider B (not connected)",
    mode: "live",
    latency: 3400,
    async process() {
      throw new Error("Provider B is not connected. Add credentials to enable it.");
    },
  },
  {
    id: "custom",
    label: "Custom model endpoint (not connected)",
    mode: "live",
    latency: 5000,
    async process() {
      throw new Error("No custom endpoint configured.");
    },
  },
];

const providers = new Map(providerCatalogue.map((p) => [p.id, p]));
let activeProviderId = demoProvider.id;

export function registerProvider(provider: AiProvider) {
  providers.set(provider.id, provider);
}

export function useProvider(id: string) {
  if (providers.has(id)) activeProviderId = id;
}

export function activeProvider(): AiProvider {
  return providers.get(activeProviderId) ?? demoProvider;
}

export function listProviders(): AiProvider[] {
  return [...providers.values()];
}

export const aiProcessingService = {
  activeProvider,
  listProviders,
  registerProvider,
  useProvider,
  isDemoMode: () => activeProvider().mode === "demo",
  process: (req: ProcessRequest) =>
    req.tool === "auto-enhance"
      ? localPythonProvider.process(req)
      : activeProvider().process(req),
};
