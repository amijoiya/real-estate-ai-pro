import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  Check,
  Download,
  Images,
  Play,
  RotateCcw,
  Sparkles,
  Upload,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { BeforeAfterSlider } from "@/components/BeforeAfterSlider";
import { DemoRenderImage } from "@/components/DemoRenderImage";
import { ObjectRemovalEditor } from "@/components/ObjectRemovalEditor";
import { AppShell } from "@/components/app/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { formatBytes } from "@/lib/format";
import {
  defaultEditSettings,
  SKY_PRESETS,
  STAGING_ROOMS,
  STAGING_STYLES,
  type ImageAsset,
  type ToolId,
} from "@/services/types";
import { store, useAppState } from "@/store/appStore";

export const Route = createFileRoute("/projects/$projectId")({
  head: () => ({
    meta: [
      { title: "Project Editor — PIXORA AI" },
      {
        name: "description",
        content: "Edit and process real-estate project images with local and demo tools.",
      },
    ],
  }),
  component: ProjectEditorPage,
});

const TOOL_GROUPS: {
  label: string;
  tools: { id: ToolId; label: string; description: string }[];
}[] = [
  {
    label: "Enhancement",
    tools: [
      { id: "auto-enhance", label: "Auto Enhance", description: "Tone, colour and clarity" },
      { id: "hdr", label: "HDR", description: "Recover highlights and shadows" },
      { id: "exposure", label: "Exposure & Colour", description: "Manual tonal control" },
    ],
  },
  {
    label: "Exterior",
    tools: [
      { id: "sky-replacement", label: "Sky Replacement", description: "Swap flat skies" },
      { id: "twilight", label: "Day to Dusk", description: "Create a twilight finish" },
      { id: "lens-correction", label: "Perspective / Lens", description: "Straighten verticals" },
    ],
  },
  {
    label: "Cleanup",
    tools: [
      {
        id: "object-removal",
        label: "Object Removal",
        description: "Fill a brushed selection with local OpenCV",
      },
      { id: "privacy-blur", label: "Privacy Blur", description: "Blur plates and faces" },
      { id: "tv-replacement", label: "TV / LCD Replacement", description: "Replace black screens" },
    ],
  },
  {
    label: "Virtual Staging",
    tools: [
      { id: "virtual-staging", label: "Virtual Staging", description: "Furnish empty rooms" },
    ],
  },
];

function ProjectEditorPage() {
  const navigate = useNavigate();
  const { projectId } = Route.useParams();
  const { projects, images, jobs } = useAppState();
  const project = projects.find((item) => item.id === projectId);
  const projectImages = useMemo(
    () => images.filter((image) => image.projectId === projectId),
    [images, projectId],
  );
  const [selectedImageIds, setSelectedImageIds] = useState<string[]>([]);
  const [focusedImageId, setFocusedImageId] = useState<string | undefined>(undefined);
  const [activeTool, setActiveTool] = useState<ToolId>("auto-enhance");
  const initializedProjectId = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (initializedProjectId.current !== projectId) {
      initializedProjectId.current = projectId;
      setSelectedImageIds(projectImages[0] ? [projectImages[0].id] : []);
      setFocusedImageId(projectImages[0]?.id);
    }
  }, [projectId, projectImages]);

  if (!project) {
    return (
      <AppShell
        title="Project not found"
        description="This project is not available in the current demo session."
      >
        <Card>
          <CardContent className="grid min-h-72 place-items-center p-8 text-center">
            <div>
              <Images className="mx-auto h-10 w-10 text-muted-foreground" />
              <h2 className="mt-4 font-display text-xl font-semibold">Project not found</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                The project may have been deleted or the link is invalid.
              </p>
              <Button className="mt-5" asChild>
                <Link to="/projects">
                  <ArrowLeft className="mr-2 h-4 w-4" /> Back to Projects
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </AppShell>
    );
  }

  const selectedImages = projectImages.filter((image) => selectedImageIds.includes(image.id));
  const focusedImage =
    projectImages.find((image) => image.id === focusedImageId) ?? projectImages[0];
  const activeJobCount = jobs.filter(
    (job) =>
      job.projectId === project.id && (job.status === "queued" || job.status === "processing"),
  ).length;

  function toggleImage(imageId: string) {
    setSelectedImageIds((current) =>
      current.includes(imageId) ? current.filter((id) => id !== imageId) : [...current, imageId],
    );
  }

  function processSelected() {
    if (activeTool === "object-removal") {
      toast.error("Paint a mask in the image preview, then apply Object Removal there.");
      return;
    }
    if (!selectedImages.length) {
      toast.error("Select at least one image to process.");
      return;
    }
    selectedImages.forEach((image) => store.enqueue(image.id, activeTool));
    toast.success(
      `${labelForTool(activeTool)} queued for ${selectedImages.length} image${selectedImages.length === 1 ? "" : "s"}.`,
    );
  }

  function updateFocusedSettings(patch: Partial<typeof defaultEditSettings>) {
    if (focusedImage) store.updateSettings(focusedImage.id, patch);
  }

  const currentJob = focusedImage ? latestJob(focusedImage.id, jobs) : undefined;
  const objectRemovalProcessing =
    currentJob?.tool === "object-removal" &&
    (currentJob.status === "queued" || currentJob.status === "processing");

  function applyObjectRemoval(mask: Blob) {
    if (!focusedImage) {
      toast.error("Select an image before using Object Removal.");
      return;
    }
    if (focusedImage.isRaw && !focusedImage.rawSrc) {
      toast.error("The original RAW file is unavailable. Re-upload this image first.");
      return;
    }
    store.enqueue(focusedImage.id, "object-removal", undefined, mask);
    toast.success(`Object Removal queued for ${focusedImage.name}.`);
  }

  return (
    <AppShell
      title={project.name}
      description={`${projectImages.length} image${projectImages.length === 1 ? "" : "s"} in this project`}
      actions={
        <>
          <Button variant="outline" asChild>
            <Link to="/projects">
              <ArrowLeft className="mr-2 h-4 w-4" /> Projects
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/dashboard">
              <Upload className="mr-2 h-4 w-4" /> Upload Images
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/bulk">Bulk Queue</Link>
          </Button>
          <Button
            onClick={processSelected}
            disabled={!selectedImages.length || activeTool === "object-removal"}
          >
            <Play className="mr-2 h-4 w-4" />
            {activeTool === "object-removal" ? "Use preview brush" : "Process Selected"}
          </Button>
        </>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge status={project.status} />
          <span className="text-sm text-muted-foreground">{selectedImageIds.length} selected</span>
          {activeJobCount ? (
            <span className="text-sm text-warning">
              {activeJobCount} active job{activeJobCount === 1 ? "" : "s"}
            </span>
          ) : null}
          <div className="ml-auto flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelectedImageIds(projectImages.map((image) => image.id))}
            >
              Select All
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setSelectedImageIds([])}>
              Clear Selection
            </Button>
          </div>
        </div>

        <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0 space-y-6">
            <Card>
              <CardHeader className="flex-row items-center justify-between space-y-0">
                <div>
                  <CardTitle>Project images</CardTitle>
                  <CardDescription>
                    Select one or more images to process with the active tool.
                  </CardDescription>
                </div>
                <span className="text-sm text-muted-foreground">{projectImages.length} total</span>
              </CardHeader>
              <CardContent>
                {projectImages.length ? (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {projectImages.map((image) => (
                      <ImageTile
                        key={image.id}
                        image={image}
                        selected={selectedImageIds.includes(image.id)}
                        job={latestJob(image.id, jobs)}
                        onSelect={() => {
                          setFocusedImageId(image.id);
                          toggleImage(image.id);
                        }}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="grid min-h-48 place-items-center rounded-lg border border-dashed border-border p-6 text-center">
                    <div>
                      <Upload className="mx-auto h-8 w-8 text-primary" />
                      <p className="mt-3 text-sm font-medium">No images in this project</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Use the upload action to add listing photos.
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Preview</CardTitle>
                <CardDescription>
                  {focusedImage ? focusedImage.name : "Select an image to inspect it."}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {focusedImage ? (
                  <Preview
                    image={focusedImage}
                    job={currentJob}
                    objectRemovalMode={activeTool === "object-removal"}
                    objectRemovalProcessing={objectRemovalProcessing}
                    onApplyObjectRemoval={applyObjectRemoval}
                  />
                ) : (
                  <EmptyPreview />
                )}
              </CardContent>
            </Card>
          </div>

          <ToolsPanel
            activeTool={activeTool}
            setActiveTool={setActiveTool}
            focusedImage={focusedImage}
            onSettingsChange={updateFocusedSettings}
            onProcess={processSelected}
          />
        </section>
      </div>
    </AppShell>
  );
}

function ImageTile({
  image,
  selected,
  job,
  onSelect,
}: {
  image: ImageAsset;
  selected: boolean;
  job?: ReturnType<typeof latestJob>;
  onSelect: () => void;
}) {
  const status = job?.status ?? (image.appliedTools.length ? "completed" : "draft");
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`overflow-hidden rounded-lg border text-left transition-colors ${selected ? "border-primary ring-1 ring-primary" : "border-border hover:bg-muted/50"}`}
    >
      <div className="relative aspect-video bg-muted">
        <img
          src={image.editedSrc ?? image.src}
          alt={image.name}
          className="h-full w-full object-cover"
        />
        {selected ? (
          <span className="absolute left-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-primary text-primary-foreground">
            <Check className="h-4 w-4" />
          </span>
        ) : null}
        <div className="absolute right-2 top-2">
          <StatusBadge status={status} />
        </div>
      </div>
      <div className="space-y-1 p-3">
        <p className="truncate text-sm font-medium">{image.name}</p>
        <p className="text-xs text-muted-foreground">
          {image.format} · {formatBytes(image.bytes)}
        </p>
        {job && (job.status === "queued" || job.status === "processing") ? (
          <Progress value={job.progress} className="mt-2" />
        ) : null}
      </div>
    </button>
  );
}

function Preview({
  image,
  job,
  objectRemovalMode,
  objectRemovalProcessing,
  onApplyObjectRemoval,
}: {
  image: ImageAsset;
  job?: ReturnType<typeof latestJob>;
  objectRemovalMode: boolean;
  objectRemovalProcessing: boolean;
  onApplyObjectRemoval: (mask: Blob) => void;
}) {
  const beforeSrc = image.isRaw ? (image.rawSrc ? image.src : undefined) : image.src;

  return (
    <div className="space-y-3">
      {objectRemovalMode ? (
        <>
          {image.editedSrc && beforeSrc ? (
            <BeforeAfterSlider
              key={image.id}
              beforeSrc={beforeSrc}
              afterSrc={image.editedSrc}
              className="aspect-16/10"
              beforeLabel="Original"
              afterLabel="Processed"
            />
          ) : null}
          <ObjectRemovalEditor
            key={`object-removal-${image.id}`}
            imageSrc={image.src}
            originalAvailable={!image.isRaw || Boolean(image.rawSrc)}
            isRaw={image.isRaw}
            originalWidth={image.width}
            originalHeight={image.height}
            isProcessing={objectRemovalProcessing}
            onApply={onApplyObjectRemoval}
          />
        </>
      ) : (
        <>
          {image.isRaw && !beforeSrc ? (
            <p className="text-sm text-destructive">
              The original RAW file is unavailable. Re-upload this image to compare its enhanced
              result.
            </p>
          ) : image.editedSrc && beforeSrc ? (
            <BeforeAfterSlider
              key={image.id}
              beforeSrc={beforeSrc}
              afterSrc={image.editedSrc}
              className="aspect-16/10"
              beforeLabel="Original"
              afterLabel="Edited"
            />
          ) : image.demoRender ? (
            <div className="space-y-3">
              <DemoRenderImage
                src={image.src}
                alt={image.name}
                render={image.demoRender}
                className="aspect-16/10 rounded-xl"
              />
              <p className="text-sm text-muted-foreground">Demo Result: {image.demoRender.note}</p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-lg border border-border bg-muted">
              <img
                src={beforeSrc ?? image.src}
                alt={image.name}
                className="max-h-128 w-full object-contain"
              />
            </div>
          )}
        </>
      )}
      {job && (job.status === "queued" || job.status === "processing") ? (
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span>
              {job.tool === "object-removal" ? "Local OpenCV processing" : "Demo processing"}
            </span>
            <span>{job.progress}%</span>
          </div>
          <Progress value={job.progress} />
        </div>
      ) : null}
      {job?.status === "failed" && job.message ? (
        <p className="text-sm text-destructive" role="alert">
          {job.message}
        </p>
      ) : null}
      {image.isRaw && !image.rawSrc ? (
        <p className="text-sm text-warning">
          The original RAW file is unavailable. Re-upload it to run local processing.
        </p>
      ) : !image.isRaw && !image.editedSrc && !image.demoRender ? (
        <p className="text-sm text-muted-foreground">
          AI preview will appear after processing. Full-resolution output will be available when a
          real processing provider is connected.
        </p>
      ) : image.editedSrc ? (
        <Button variant="outline" size="sm" asChild>
          <a href={image.editedSrc} download={image.name.replace(/\.[^.]+$/, "-edited.jpg")}>
            <Download className="mr-2 h-4 w-4" /> Download edited preview
          </a>
        </Button>
      ) : null}
    </div>
  );
}

function ToolsPanel({
  activeTool,
  setActiveTool,
  focusedImage,
  onSettingsChange,
  onProcess,
}: {
  activeTool: ToolId;
  setActiveTool: (tool: ToolId) => void;
  focusedImage: ImageAsset | undefined;
  onSettingsChange: (patch: Partial<typeof defaultEditSettings>) => void;
  onProcess: () => void;
}) {
  const settings = focusedImage?.settings ?? defaultEditSettings;
  return (
    <Card className="h-fit xl:sticky xl:top-24">
      <CardHeader>
        <CardTitle>Editing tools</CardTitle>
        <CardDescription>
          {activeTool === "object-removal"
            ? "Local OpenCV inpainting · one focused image at a time"
            : activeTool === "auto-enhance"
              ? "Local Python image processing"
              : "Demo processor · no external model connected"}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {TOOL_GROUPS.map((group) => (
          <div key={group.label} className="space-y-2">
            <Label className="text-xs uppercase tracking-wide text-muted-foreground">
              {group.label}
            </Label>
            <div className="grid gap-2">
              {group.tools.map((tool) => (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => setActiveTool(tool.id)}
                  className={`rounded-md border p-3 text-left ${activeTool === tool.id ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50"}`}
                >
                  <span className="block text-sm font-medium">{tool.label}</span>
                  <span className="block text-xs text-muted-foreground">{tool.description}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
        <div className="space-y-4 border-t border-border pt-4">
          <div className="flex items-center justify-between">
            <Label>Intensity</Label>
            <span className="text-xs text-muted-foreground">{settings.intensity}%</span>
          </div>
          <Slider
            value={[settings.intensity]}
            min={0}
            max={100}
            step={1}
            onValueChange={([value]) =>
              value !== undefined && onSettingsChange({ intensity: value })
            }
          />
          {activeTool === "sky-replacement" ? (
            <SettingSelect
              label="Sky preset"
              value={settings.sky}
              options={SKY_PRESETS.map((preset) => ({ value: preset.id, label: preset.label }))}
              onChange={(value) => onSettingsChange({ sky: value as typeof settings.sky })}
            />
          ) : null}
          {activeTool === "virtual-staging" ? (
            <>
              <SettingSelect
                label="Room"
                value={settings.room}
                options={STAGING_ROOMS.map((room) => ({ value: room.id, label: room.label }))}
                onChange={(value) => onSettingsChange({ room: value as typeof settings.room })}
              />
              <SettingSelect
                label="Style"
                value={settings.style}
                options={STAGING_STYLES.map((style) => ({ value: style.id, label: style.label }))}
                onChange={(value) => onSettingsChange({ style: value as typeof settings.style })}
              />
            </>
          ) : null}
          {activeTool === "twilight" ? (
            <SettingSlider
              label="Dusk warmth"
              value={settings.duskWarmth}
              onChange={(value) => onSettingsChange({ duskWarmth: value })}
            />
          ) : null}
          <div className="flex gap-2">
            <Button
              className="flex-1"
              onClick={onProcess}
              disabled={!focusedImage || activeTool === "object-removal"}
            >
              <Sparkles className="mr-2 h-4 w-4" />
              {activeTool === "object-removal"
                ? "Paint in preview"
                : `Apply ${labelForTool(activeTool)}`}
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Reset settings"
              onClick={() => onSettingsChange(defaultEditSettings)}
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function SettingSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function SettingSlider({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between">
        <Label>{label}</Label>
        <span className="text-xs text-muted-foreground">{value}%</span>
      </div>
      <Slider
        value={[value]}
        min={0}
        max={100}
        step={1}
        onValueChange={([next]) => next !== undefined && onChange(next)}
      />
    </div>
  );
}

function latestJob(imageId: string, jobs: ReturnType<typeof useAppState>["jobs"]) {
  return jobs.find((job) => job.imageId === imageId);
}

function labelForTool(tool: ToolId) {
  return (
    TOOL_GROUPS.flatMap((group) => group.tools).find((item) => item.id === tool)?.label ?? tool
  );
}

function EmptyPreview() {
  return (
    <div className="grid min-h-64 place-items-center rounded-lg border border-dashed border-border p-6 text-center">
      <p className="text-sm text-muted-foreground">Select an image to preview it.</p>
    </div>
  );
}
