export type ProjectStatus = "draft" | "uploading" | "processing" | "completed" | "failed";

export type JobStatus = "queued" | "processing" | "completed" | "failed";

export type ToolId =
  | "auto-enhance"
  | "hdr"
  | "exposure"
  | "lens-correction"
  | "sky-replacement"
  | "object-removal"
  | "twilight"
  | "virtual-staging"
  | "tv-replacement"
  | "privacy-blur";

export type SkyPreset = "clear-blue" | "sunset" | "golden-hour" | "twilight" | "dawn";

export type StagingRoom =
  "living-room" | "bedroom" | "kitchen" | "dining-room" | "home-office" | "bathroom";

export type StagingStyle = "modern" | "scandinavian" | "luxury" | "minimalist" | "coastal";

export interface EditSettings {
  intensity: number;
  exposure: number;
  contrast: number;
  warmth: number;
  saturation: number;
  sky: SkyPreset;
  duskWarmth: number;
  windowGlow: number;
  room: StagingRoom;
  style: StagingStyle;
}

export const defaultEditSettings: EditSettings = {
  intensity: 65,
  exposure: 0,
  contrast: 0,
  warmth: 0,
  saturation: 0,
  sky: "golden-hour",
  duskWarmth: 55,
  windowGlow: 60,
  room: "living-room",
  style: "modern",
};

export interface DemoRenderMetadata {
  filter: string;
  overlay?: string | undefined;
  overlayOpacity?: number | undefined;
  replacementSrc?: string | undefined;
  note: string;
  provider: string;
  renderedAt: string;
}

export interface ImageAsset {
  id: string;
  projectId: string;
  name: string;
  /** Browser-displayable source preview; uploaded RAW files use a decoded JPEG here. */
  src: string;
  /** Original uploaded RAW file; absent for previews and demo-seeded images. */
  rawSrc?: string | undefined;
  /** Rendered/edited source used by the demo processor */
  editedSrc?: string | undefined;
  format: string;
  isRaw: boolean;
  bytes: number;
  width: number;
  height: number;
  createdAt: string;
  appliedTools: ToolId[];
  settings: EditSettings;
  demoRender?: DemoRenderMetadata | undefined;
  qualityScore?: number | undefined;
}

export interface Project {
  id: string;
  name: string;
  address: string;
  status: ProjectStatus;
  createdAt: string;
  updatedAt: string;
  coverSrc: string;
  imageIds: string[];
}

export interface ProcessingJob {
  id: string;
  imageId: string;
  imageName: string;
  projectId: string;
  tool: ToolId;
  presetId?: string | undefined;
  status: JobStatus;
  progress: number;
  createdAt: string;
  provider: string;
  message?: string | undefined;
  objectRemovalMask?: Blob | undefined;
}

export interface ToolDefinition {
  id: ToolId;
  label: string;
  description: string;
  credits: number;
}

export const TOOLS: ToolDefinition[] = [
  {
    id: "auto-enhance",
    label: "Auto Enhance",
    description: "Balanced exposure, colour and clarity in one pass.",
    credits: 1,
  },
  { id: "hdr", label: "HDR Merge", description: "Recover highlights and shadows.", credits: 2 },
  { id: "exposure", label: "Exposure & Colour", description: "Manual tonal control.", credits: 1 },
  {
    id: "lens-correction",
    label: "Lens & Perspective",
    description: "Straighten verticals, remove distortion.",
    credits: 1,
  },
  {
    id: "sky-replacement",
    label: "Sky Replacement",
    description: "Swap flat skies for a curated library.",
    credits: 2,
  },
  {
    id: "object-removal",
    label: "Object Removal",
    description: "Fill a brushed selection using local OpenCV inpainting.",
    credits: 3,
  },
  {
    id: "twilight",
    label: "Day to Dusk",
    description: "Convert daytime shots into twilight hero images.",
    credits: 3,
  },
  {
    id: "virtual-staging",
    label: "Virtual Staging",
    description: "Furnish empty rooms by type and style.",
    credits: 4,
  },
  {
    id: "tv-replacement",
    label: "TV / LCD Replacement",
    description: "Replace black screens with clean content.",
    credits: 2,
  },
  {
    id: "privacy-blur",
    label: "License Plate & Privacy Blur",
    description: "Blur plates, faces and house numbers.",
    credits: 1,
  },
];

export const SKY_PRESETS: { id: SkyPreset; label: string; swatch: string }[] = [
  { id: "clear-blue", label: "Clear Blue", swatch: "linear-gradient(160deg,#5fa8ff,#bfe0ff)" },
  { id: "sunset", label: "Sunset", swatch: "linear-gradient(160deg,#ff7a4d,#ffd08a)" },
  { id: "golden-hour", label: "Golden Hour", swatch: "linear-gradient(160deg,#ffab3f,#ffe0a3)" },
  { id: "twilight", label: "Twilight", swatch: "linear-gradient(160deg,#3b2a6b,#ff7d84)" },
  { id: "dawn", label: "Dawn", swatch: "linear-gradient(160deg,#8a7ad1,#ffc2b4)" },
];

export const STAGING_ROOMS: { id: StagingRoom; label: string }[] = [
  { id: "living-room", label: "Living Room" },
  { id: "bedroom", label: "Bedroom" },
  { id: "kitchen", label: "Kitchen" },
  { id: "dining-room", label: "Dining Room" },
  { id: "home-office", label: "Home Office" },
  { id: "bathroom", label: "Bathroom" },
];

export const STAGING_STYLES: { id: StagingStyle; label: string }[] = [
  { id: "modern", label: "Modern" },
  { id: "scandinavian", label: "Scandinavian" },
  { id: "luxury", label: "Luxury" },
  { id: "minimalist", label: "Minimalist" },
  { id: "coastal", label: "Coastal" },
];

export interface Preset {
  id: string;
  label: string;
  description: string;
  tools: ToolId[];
}

export const PRESETS: Preset[] = [
  {
    id: "mls-standard",
    label: "MLS Standard",
    description: "Auto enhance + lens correction",
    tools: ["auto-enhance", "lens-correction"],
  },
  {
    id: "hdr-bright",
    label: "HDR Bright & Airy",
    description: "HDR merge with a light, warm finish",
    tools: ["hdr", "auto-enhance"],
  },
  {
    id: "hero-twilight",
    label: "Hero Twilight",
    description: "Day to dusk with window glow",
    tools: ["twilight", "sky-replacement"],
  },
  {
    id: "sky-only",
    label: "Sky Swap",
    description: "Replace the sky, keep the rest",
    tools: ["sky-replacement"],
  },
  {
    id: "listing-ready",
    label: "Listing Ready",
    description: "Enhance, declutter and blur plates",
    tools: ["auto-enhance", "object-removal", "privacy-blur"],
  },
];
