import { createFileRoute } from "@tanstack/react-router";
import { Check, FolderPlus, ImagePlus, Loader2, Plus, Sparkles, Upload } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { BeforeAfterSlider } from "@/components/BeforeAfterSlider";
import { DemoRenderImage } from "@/components/DemoRenderImage";
import { AppShell } from "@/components/app/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { formatBytes, formatNumber, relativeTime } from "@/lib/format";
import { isRawFile, isSupportedFile, rawConnector } from "@/services/rawConnector";
import { storage } from "@/services/storageService";
import { defaultEditSettings, type ImageAsset } from "@/services/types";
import { store, useAppState } from "@/store/appStore";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — PIXORA AI" },
      { name: "description", content: "Upload and enhance real estate listing photos." },
    ],
  }),
  component: DashboardPage,
});

const ACCEPTED_FILES =
  ".jpg,.jpeg,.png,.tif,.tiff,.webp,.dng,.cr2,.cr3,.nef,.arw,.raf,.orf,.rw2";

function makeId() {
  return globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2, 10);
}

function DashboardPage() {
  const { projects, images, jobs, usage } = useAppState();
  const [selectedProjectId, setSelectedProjectId] = useState(projects[0]?.id ?? "");
  const [selectedImageIds, setSelectedImageIds] = useState<string[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
  const [uploadStatus, setUploadStatus] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedProject = projects.find((project) => project.id === selectedProjectId);
  const projectImages = useMemo(
    () => images.filter((image) => image.projectId === selectedProjectId),
    [images, selectedProjectId],
  );
  const selectedImages = projectImages.filter((image) => selectedImageIds.includes(image.id));
  const activeImageId = selectedImageIds[selectedImageIds.length - 1];
  const previewImage = projectImages.find((image) => image.id === activeImageId);
  const previewBeforeSrc = previewImage?.isRaw
    ? previewImage.rawSrc
      ? previewImage.src
      : undefined
    : previewImage?.src;

  useEffect(() => {
    if (!selectedProjectId && projects[0]) setSelectedProjectId(projects[0].id);
    if (selectedProjectId && !projects.some((project) => project.id === selectedProjectId)) {
      setSelectedProjectId(projects[0]?.id ?? "");
      setSelectedImageIds([]);
    }
  }, [projects, selectedProjectId]);

  useEffect(() => {
    for (const project of projects) {
      const projectJobs = jobs.filter((job) => job.projectId === project.id);
      if (!projectJobs.length) continue;
      if (projectJobs.some((job) => job.status === "queued" || job.status === "processing")) {
        if (project.status !== "processing") store.setProjectStatus(project.id, "processing");
      } else if (projectJobs.every((job) => job.status === "completed")) {
        if (project.status !== "completed") store.setProjectStatus(project.id, "completed");
      } else if (projectJobs.every((job) => job.status === "failed")) {
        if (project.status !== "failed") store.setProjectStatus(project.id, "failed");
      }
    }
  }, [jobs, projects]);

  function selectProject(projectId: string) {
    setSelectedProjectId(projectId);
    setSelectedImageIds([]);
  }

  function submitProject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = projectName.trim();
    if (!name) {
      toast.error("Enter a project name.");
      return;
    }
    const project = store.createProject(name);
    setSelectedProjectId(project.id);
    setSelectedImageIds([]);
    setProjectName("");
    setCreateOpen(false);
    toast.success(`Created ${project.name}.`);
  }

  async function uploadFiles(fileList: FileList | null) {
    if (!selectedProject) {
      toast.error("Create or select a project before uploading.");
      return;
    }
    if (!fileList?.length) {
      toast.error("Choose at least one image to upload.");
      return;
    }

    const files = Array.from(fileList);
    const unsupported = files.filter((file) => !isSupportedFile(file.name));
    if (unsupported.length) {
      toast.error(
        `Unsupported file${unsupported.length > 1 ? "s" : ""}: ${unsupported.map((file) => file.name).join(", ")}`,
      );
    }
    const supported = files.filter((file) => isSupportedFile(file.name));
    if (!supported.length) return;

    setUploading(true);
    store.setProjectStatus(selectedProject.id, "uploading");
    const addedIds: string[] = [];
    try {
      for (const file of supported) {
        const id = makeId();
        const isRaw = isRawFile(file.name);
        setUploadStatus(
          isRaw ? `Decoding RAW preview for ${file.name}...` : `Preparing ${file.name}...`,
        );
        const extension = file.name.split(".").pop()?.toUpperCase() ?? "IMAGE";
        const preview = await rawConnector().decodePreview(file);
        if (isRaw && !preview.previewUrl) {
          throw new Error(`Could not create a JPEG preview for ${file.name}.`);
        }
        const stored = await storage().put(
          `originals/${selectedProject.id}/${id}.${extension.toLowerCase()}`,
          file,
          (progress) => setUploadProgress((current) => ({ ...current, [file.name]: progress })),
        );
        const image: ImageAsset = {
          id,
          projectId: selectedProject.id,
          name: file.name,
          ...(isRaw ? { rawSrc: stored.url } : {}),
          src: preview.previewUrl || stored.url,
          format: extension,
          isRaw,
          bytes: stored.bytes,
          width: preview.width,
          height: preview.height,
          createdAt: new Date().toISOString(),
          appliedTools: [],
          settings: { ...defaultEditSettings },
        };
        store.addImage(image);
        addedIds.push(image.id);
      }
      setSelectedImageIds((current) => [...current, ...addedIds]);
      store.setProjectStatus(selectedProject.id, "draft");
      toast.success(`${addedIds.length} image${addedIds.length === 1 ? "" : "s"} uploaded.`);
    } catch (error) {
      store.setProjectStatus(selectedProject.id, "failed");
      toast.error(
        error instanceof Error ? error.message : "Upload or RAW preview generation failed.",
      );
    } finally {
      setUploading(false);
      setUploadStatus("");
      setUploadProgress({});
    }
  }

  function toggleImage(imageId: string) {
    setSelectedImageIds((current) =>
      current.includes(imageId) ? current.filter((id) => id !== imageId) : [...current, imageId],
    );
  }

  function autoEnhance() {
    if (!selectedProject) {
      toast.error("Create or select a project first.");
      return;
    }
    if (!selectedImages.length) {
      toast.error("Select at least one image to enhance.");
      return;
    }
    selectedImages.forEach((image) => store.enqueue(image.id, "auto-enhance"));
    toast.success(
      `Auto Enhance queued for ${selectedImages.length} image${selectedImages.length === 1 ? "" : "s"}.`,
    );
  }

  const imagesRemaining = Math.max(usage.imageQuota - usage.imagesProcessed, 0);
  const storageUsed = usage.storageOriginals + usage.storageEdited + usage.storageRaw;
  const recentJobs = jobs.slice(0, 8);

  return (
    <AppShell
      title="Dashboard"
      description="Upload a shoot, enhance your selected images, and track demo processing."
      actions={
        <>
          <Button variant="outline" onClick={() => setCreateOpen(true)}>
            <FolderPlus className="mr-2 h-4 w-4" /> Create Project
          </Button>
          <Button onClick={() => fileInputRef.current?.click()} disabled={uploading}>
            <Upload className="mr-2 h-4 w-4" /> Upload Images
          </Button>
        </>
      }
    >
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPTED_FILES}
        multiple
        className="hidden"
        onChange={(event) => {
          void uploadFiles(event.target.files);
          event.target.value = "";
        }}
      />

      <div className="space-y-6">
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            label="Images used"
            value={`${formatNumber(usage.imagesProcessed)} / ${formatNumber(usage.imageQuota)}`}
            detail={`${formatNumber(imagesRemaining)} remaining`}
          />
          <SummaryCard
            label="Storage used"
            value={formatBytes(storageUsed)}
            detail={`of ${formatBytes(usage.storageQuota)}`}
          />
          <SummaryCard
            label="Current plan"
            value={usage.plan}
            detail={`${formatNumber(usage.apiCalls)} API calls`}
          />
          <SummaryCard
            label="Active jobs"
            value={String(
              jobs.filter((job) => job.status === "queued" || job.status === "processing").length,
            )}
            detail={`${jobs.filter((job) => job.status === "completed").length} completed`}
          />
        </section>

        <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle>Recent projects</CardTitle>
                <CardDescription>Select a project to upload and process images.</CardDescription>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Create project"
                onClick={() => setCreateOpen(true)}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {projects.slice(0, 6).map((project) => (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => selectProject(project.id)}
                  className={`flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors ${selectedProjectId === project.id ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50"}`}
                >
                  <img
                    src={project.coverSrc}
                    alt=""
                    className="h-12 w-16 rounded-md object-cover"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{project.name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {project.imageIds.length} image{project.imageIds.length === 1 ? "" : "s"} ·
                      updated {relativeTime(project.updatedAt)}
                    </span>
                  </span>
                  <StatusBadge status={project.status} />
                </button>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Processing queue</CardTitle>
              <CardDescription>Recent demo jobs and their current status.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {recentJobs.length ? (
                recentJobs.map((job) => (
                  <div key={job.id} className="space-y-2">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="min-w-0 truncate font-medium">{job.imageName}</span>
                      <StatusBadge status={job.status} />
                    </div>
                    {job.status === "queued" || job.status === "processing" ? (
                      <Progress value={job.progress} />
                    ) : null}
                    {job.status === "failed" && job.message ? (
                      <p className="text-xs text-destructive">{job.message}</p>
                    ) : null}
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">No processing jobs yet.</p>
              )}
            </CardContent>
          </Card>
        </section>

        <section className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
          <Card>
            <CardHeader>
              <CardTitle>{selectedProject ? selectedProject.name : "Choose a project"}</CardTitle>
              <CardDescription>
                Upload images here, then select one or more for Auto Enhance.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-lg border border-dashed border-border p-5 text-center">
                <ImagePlus className="mx-auto h-8 w-8 text-primary" />
                <p className="mt-2 text-sm font-medium">Add listing images</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  JPEG, PNG, TIFF, WebP, DNG, CR2, CR3, NEF, ARW, RAF, ORF or RW2
                </p>
                <Button
                  className="mt-4"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading || !selectedProject}
                >
                  {uploading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="mr-2 h-4 w-4" />
                  )}
                  {uploading ? "Uploading..." : "Choose images"}
                </Button>
                {uploadStatus ? (
                  <p className="mt-2 text-xs text-muted-foreground" role="status">
                    {uploadStatus}
                  </p>
                ) : null}
              </div>
              {Object.entries(uploadProgress).map(([name, progress]) => (
                <div key={name} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="truncate">{name}</span>
                    <span>{progress}%</span>
                  </div>
                  <Progress value={progress} />
                </div>
              ))}
              <div className="space-y-2">
                {projectImages.length ? (
                  projectImages.map((image) => (
                    <label
                      key={image.id}
                      className="flex cursor-pointer items-center gap-3 rounded-md border border-border p-2 hover:bg-muted/50"
                    >
                      <input
                        type="checkbox"
                        checked={selectedImageIds.includes(image.id)}
                        onChange={() => toggleImage(image.id)}
                      />
                      <img src={image.src} alt="" className="h-10 w-14 rounded object-cover" />
                      <span className="min-w-0 flex-1 truncate text-sm">{image.name}</span>
                      {image.appliedTools.includes("auto-enhance") ? (
                        <Check className="h-4 w-4 text-success" />
                      ) : null}
                    </label>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">No images in this project yet.</p>
                )}
              </div>
              <Button
                className="w-full"
                onClick={autoEnhance}
                disabled={uploading || !selectedImages.length}
              >
                <Sparkles className="mr-2 h-4 w-4" /> Auto Enhance selected
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Completed result</CardTitle>
              <CardDescription>
                Before/after comparison is available for demo assets that include an edited
                reference.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {previewImage?.isRaw && !previewBeforeSrc ? (
                <p className="text-sm text-destructive">
                  The original RAW file is unavailable. Upload this image again to compare its
                  enhanced result.
                </p>
              ) : previewImage?.editedSrc && previewBeforeSrc ? (
                <BeforeAfterSlider
                  key={previewImage.id}
                  beforeSrc={previewBeforeSrc}
                  afterSrc={previewImage.editedSrc}
                  className="aspect-16/10"
                  beforeLabel="Original"
                  afterLabel="Enhanced"
                />
              ) : previewImage?.demoRender ? (
                <div className="space-y-3">
                  <DemoRenderImage
                    src={previewImage.src}
                    alt={previewImage.name}
                    render={previewImage.demoRender}
                    className="aspect-16/10 rounded-xl"
                  />
                  <p className="text-sm text-muted-foreground">
                    Demo Result: {previewImage.demoRender.note}
                  </p>
                </div>
              ) : (
                <div className="grid min-h-56 place-items-center rounded-lg border border-dashed border-border p-6 text-center">
                  <div>
                    <Sparkles className="mx-auto h-8 w-8 text-primary" />
                    <p className="mt-3 text-sm font-medium">Select a completed demo image</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Uploaded Auto Enhance jobs report progress and completion through the queue.
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </section>
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create a project</DialogTitle>
            <DialogDescription>
              Give this property a name so you can keep its images together.
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={submitProject}>
            <div className="space-y-2">
              <Label htmlFor="project-name">Project name</Label>
              <Input
                id="project-name"
                value={projectName}
                onChange={(event) => setProjectName(event.target.value)}
                placeholder="123 Oak Street"
                autoFocus
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Create project</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

function SummaryCard({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardDescription>{label}</CardDescription>
        <CardTitle className="font-display text-2xl">{value}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-xs text-muted-foreground">{detail}</p>
      </CardContent>
    </Card>
  );
}
