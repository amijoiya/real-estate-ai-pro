import { useSyncExternalStore } from "react";

import exteriorAfter from "@/assets/exterior-after.jpg";
import exteriorBefore from "@/assets/exterior-before.jpg";
import interiorEmpty from "@/assets/interior-empty.jpg";
import interiorStaged from "@/assets/interior-staged.jpg";
import { aiProcessingService } from "@/services/aiProcessingService";
import {
  defaultEditSettings,
  type EditSettings,
  type ImageAsset,
  type ProcessingJob,
  type Project,
  type ProjectStatus,
  type ToolId,
} from "@/services/types";

export const DEMO_ASSETS = {
  exteriorBefore,
  exteriorAfter,
  interiorEmpty,
  interiorStaged,
};

export interface UsageState {
  plan: "Free" | "Starter" | "Pro" | "Business" | "Enterprise";
  imagesProcessed: number;
  imageQuota: number;
  storageOriginals: number;
  storageEdited: number;
  storageRaw: number;
  storageQuota: number;
  apiCalls: number;
  apiQuota: number;
}

export interface AppState {
  user: { name: string; email: string } | null;
  projects: Project[];
  images: ImageAsset[];
  jobs: ProcessingJob[];
  usage: UsageState;
}

const now = Date.now();
const iso = (minsAgo: number) => new Date(now - minsAgo * 60000).toISOString();
const uid = () => Math.random().toString(36).slice(2, 10);

function seedImage(partial: Partial<ImageAsset> & { projectId: string; name: string }): ImageAsset {
  return {
    id: uid(),
    src: exteriorBefore,
    format: "JPEG",
    isRaw: false,
    bytes: 8_400_000,
    width: 1600,
    height: 1000,
    createdAt: iso(200),
    appliedTools: [],
    settings: { ...defaultEditSettings },
    ...partial,
  };
}

function seed(): AppState {
  const p1: Project = {
    id: "p-oakridge",
    name: "24 Oakridge Drive",
    address: "Oakridge Drive, Westlake",
    status: "completed",
    createdAt: iso(4000),
    updatedAt: iso(120),
    coverSrc: exteriorAfter,
    imageIds: [],
  };
  const p2: Project = {
    id: "p-harbour",
    name: "Harbour View Loft",
    address: "12 Harbour Quay",
    status: "processing",
    createdAt: iso(2600),
    updatedAt: iso(20),
    coverSrc: interiorStaged,
    imageIds: [],
  };
  const p3: Project = {
    id: "p-maple",
    name: "Maple Street Bungalow",
    address: "88 Maple Street",
    status: "draft",
    createdAt: iso(900),
    updatedAt: iso(300),
    coverSrc: interiorEmpty,
    imageIds: [],
  };
  const p4: Project = {
    id: "p-crestline",
    name: "Crestline Residence",
    address: "5 Crestline Ave",
    status: "draft",
    createdAt: iso(8000),
    updatedAt: iso(600),
    coverSrc: exteriorBefore,
    imageIds: [],
  };

  const images: ImageAsset[] = [
    seedImage({
      projectId: p1.id,
      name: "front-elevation.jpg",
      src: exteriorBefore,
      appliedTools: ["auto-enhance", "twilight"],
      qualityScore: 96,
    }),
    seedImage({
      projectId: p1.id,
      name: "front-elevation.dng",
      src: exteriorBefore,
      isRaw: true,
      format: "DNG",
      bytes: 42_800_000,
    }),
    seedImage({
      projectId: p2.id,
      name: "living-room.jpg",
      src: interiorEmpty,
      appliedTools: ["virtual-staging"],
      qualityScore: 92,
    }),
    seedImage({ projectId: p2.id, name: "living-room-wide.jpg", src: interiorEmpty }),
    seedImage({ projectId: p3.id, name: "empty-lounge.jpg", src: interiorEmpty }),
    seedImage({
      projectId: p4.id,
      name: "rear-yard.cr2",
      src: exteriorBefore,
      isRaw: true,
      format: "CR2",
      bytes: 38_200_000,
    }),
  ];

  for (const project of [p1, p2, p3, p4]) {
    project.imageIds = images.filter((i) => i.projectId === project.id).map((i) => i.id);
  }

  const jobs: ProcessingJob[] = [
    {
      id: uid(),
      imageId: images[2]!.id,
      imageName: images[2]!.name,
      projectId: p2.id,
      tool: "virtual-staging",
      status: "completed",
      progress: 100,
      createdAt: iso(35),
      provider: "demo",
    },
    {
      id: uid(),
      imageId: images[3]!.id,
      imageName: images[3]!.name,
      projectId: p2.id,
      tool: "auto-enhance",
      status: "processing",
      progress: 62,
      createdAt: iso(4),
      provider: "demo",
    },
  ];

  return {
    user: { name: "Amir Joiya", email: "amir@pixora.ai" },
    projects: [p1, p2, p3, p4],
    images,
    jobs,
    usage: {
      plan: "Pro",
      imagesProcessed: 1284,
      imageQuota: 2000,
      storageOriginals: 18_200_000_000,
      storageEdited: 9_400_000_000,
      storageRaw: 26_800_000_000,
      storageQuota: 100_000_000_000,
      apiCalls: 4210,
      apiQuota: 10000,
    },
  };
}

let state: AppState = seed();
const listeners = new Set<() => void>();

function emit() {
  state = { ...state };
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return state;
}

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export const store = {
  get: () => state,

  signIn(name: string, email: string) {
    state.user = { name, email };
    emit();
  },
  signOut() {
    state.user = null;
    emit();
  },

  createProject(name: string, address = ""): Project {
    const project: Project = {
      id: `p-${uid()}`,
      name,
      address,
      status: "draft",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      coverSrc: exteriorBefore,
      imageIds: [],
    };
    state.projects = [project, ...state.projects];
    emit();
    return project;
  },
  renameProject(id: string, name: string) {
    state.projects = state.projects.map((p) =>
      p.id === id ? { ...p, name, updatedAt: new Date().toISOString() } : p,
    );
    emit();
  },
  deleteProject(id: string) {
    state.projects = state.projects.filter((p) => p.id !== id);
    state.images = state.images.filter((i) => i.projectId !== id);
    emit();
  },
  setProjectStatus(id: string, status: ProjectStatus) {
    state.projects = state.projects.map((p) =>
      p.id === id ? { ...p, status, updatedAt: new Date().toISOString() } : p,
    );
    emit();
  },

  addImage(image: ImageAsset) {
    state.images = [image, ...state.images];
    state.projects = state.projects.map((p) =>
      p.id === image.projectId
        ? { ...p, imageIds: [image.id, ...p.imageIds], updatedAt: new Date().toISOString() }
        : p,
    );
    emit();
  },
  deleteImage(id: string) {
    state.images = state.images.filter((i) => i.id !== id);
    state.projects = state.projects.map((p) => ({
      ...p,
      imageIds: p.imageIds.filter((i) => i !== id),
    }));
    emit();
  },
  updateImage(id: string, patch: Partial<ImageAsset>) {
    state.images = state.images.map((i) => (i.id === id ? { ...i, ...patch } : i));
    emit();
  },
  updateSettings(id: string, patch: Partial<EditSettings>) {
    state.images = state.images.map((i) =>
      i.id === id ? { ...i, settings: { ...i.settings, ...patch } } : i,
    );
    emit();
  },

  enqueue(
    imageId: string,
    tool: ToolId,
    presetId?: string,
    objectRemovalMask?: Blob,
  ): ProcessingJob {
    const image = state.images.find((i) => i.id === imageId);
    const job: ProcessingJob = {
      id: uid(),
      imageId,
      imageName: image?.name ?? "image",
      projectId: image?.projectId ?? "",
      tool,
      presetId,
      status: "queued",
      progress: 0,
      createdAt: new Date().toISOString(),
      provider:
        tool === "auto-enhance"
          ? "local-python"
          : tool === "object-removal"
            ? "local-opencv"
            : aiProcessingService.activeProvider().id,
      objectRemovalMask,
    };
    state.jobs = [job, ...state.jobs];
    emit();
    runJob(job.id);
    return job;
  },
  updateJob(id: string, patch: Partial<ProcessingJob>) {
    state.jobs = state.jobs.map((j) => (j.id === id ? { ...j, ...patch } : j));
    emit();
  },
  retryJob(id: string) {
    const job = state.jobs.find((item) => item.id === id);
    if (!job || job.status !== "failed") return;
    store.updateJob(id, { status: "queued", progress: 0 });
    runJob(id);
  },
  clearCompletedJobs() {
    state.jobs = state.jobs.filter((j) => j.status !== "completed");
    emit();
  },
  incrementUsage(images: number) {
    state.usage = {
      ...state.usage,
      imagesProcessed: state.usage.imagesProcessed + images,
      apiCalls: state.usage.apiCalls + images,
      storageEdited: state.usage.storageEdited + images * 6_000_000,
    };
    emit();
  },
  setPlan(plan: UsageState["plan"]) {
    state.usage = { ...state.usage, plan };
    emit();
  },
};

function runJob(jobId: string) {
  const tick = () => {
    const job = state.jobs.find((j) => j.id === jobId);
    if (!job || job.status === "completed" || job.status === "failed") return;
    const next = Math.min(100, job.progress + 8 + Math.random() * 16);
    const status = "processing";
    store.updateJob(jobId, { progress: Math.round(next), status });
    if (next >= 100) {
      void finishJob(jobId);
      return;
    }
    setTimeout(tick, 260 + Math.random() * 240);
  };
  setTimeout(tick, 200);
}

async function finishJob(jobId: string) {
  const job = state.jobs.find((item) => item.id === jobId);
  const image = job ? state.images.find((item) => item.id === job.imageId) : undefined;
  if (!job || !image) return;

  try {
    const result = await aiProcessingService.process({
      imageId: image.id,
      fileName: image.name,
      src: image.src,
      rawSrc: image.rawSrc,
      objectRemovalMask: job.objectRemovalMask,
      tool: job.tool,
      settings: image.settings,
      assets: {
        twilight: DEMO_ASSETS.exteriorAfter,
        staged: DEMO_ASSETS.interiorStaged,
      },
    });
    const currentJob = state.jobs.find((item) => item.id === jobId);
    if (!currentJob || currentJob.status === "failed") return;
    store.updateImage(image.id, {
      appliedTools: Array.from(new Set([...image.appliedTools, job.tool])),
      editedSrc: result.editedSrc ?? image.editedSrc,
      demoRender: result.editedSrc ? undefined : {
        filter: result.filter,
        overlay: result.overlay,
        overlayOpacity: result.overlayOpacity,
        replacementSrc: result.replacementSrc,
        note: result.note,
        provider: job.provider,
        renderedAt: new Date().toISOString(),
      },
      ...(job.tool === "object-removal"
        ? {}
        : {
            qualityScore: 88 + Math.round(Math.random() * 11),
          }),
    });
    store.updateJob(jobId, {
      status: "completed",
      progress: 100,
      objectRemovalMask: undefined,
    });
    store.incrementUsage(1);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : job.tool === "object-removal"
          ? "Local OpenCV object removal failed."
          : "Demo processing failed.";
    store.updateJob(jobId, { status: "failed", progress: 100, message });
  }
}
