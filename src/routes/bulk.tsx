import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { Check, ChevronRight, Images, Play, RotateCcw, Trash2, Upload } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/app/AppShell";
import { DemoRenderImage } from "@/components/DemoRenderImage";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatNumber } from "@/lib/format";
import { PRESETS, TOOLS, type ToolId } from "@/services/types";
import { store, useAppState } from "@/store/appStore";

export const Route = createFileRoute("/bulk")({
  head: () => ({
    meta: [
      { title: "Bulk & Queue — PIXORA AI" },
      { name: "description", content: "Process multiple real-estate images with the demo queue." },
    ],
  }),
  component: BulkPage,
});

function BulkPage() {
  const navigate = useNavigate();
  const { projects, images, jobs, usage } = useAppState();
  const [projectId, setProjectId] = useState(projects[0]?.id ?? "");
  const [selectedImageIds, setSelectedImageIds] = useState<string[]>([]);
  const [selectionMode, setSelectionMode] = useState<"tool" | "preset">("tool");
  const [toolId, setToolId] = useState<ToolId>("auto-enhance");
  const [presetId, setPresetId] = useState(PRESETS[0]?.id ?? "");

  const project = projects.find((item) => item.id === projectId);
  const projectImages = useMemo(
    () => images.filter((image) => image.projectId === projectId),
    [images, projectId],
  );
  const projectJobs = jobs.filter((job) => job.projectId === projectId);
  const activeJobs = jobs.filter((job) => job.status === "queued" || job.status === "processing");
  const completedJobs = jobs.filter((job) => job.status === "completed");
  const selectedPreset = PRESETS.find((preset) => preset.id === presetId);

  function changeProject(nextProjectId: string) {
    setProjectId(nextProjectId);
    setSelectedImageIds([]);
  }

  function toggleImage(imageId: string) {
    setSelectedImageIds((current) =>
      current.includes(imageId) ? current.filter((id) => id !== imageId) : [...current, imageId],
    );
  }

  function addToQueue() {
    if (!project) {
      toast.error("Select a project first.");
      return;
    }
    if (!selectedImageIds.length) {
      toast.error("Select at least one image.");
      return;
    }
    const selectedTool = selectionMode === "preset" ? selectedPreset?.tools[0] : toolId;
    if (!selectedTool) {
      toast.error("Choose a valid tool or preset.");
      return;
    }
    if (selectedTool === "object-removal") {
      toast.error("Object Removal needs a brush mask. Open an image in its Project Editor.");
      return;
    }
    selectedImageIds.forEach((imageId) =>
      store.enqueue(imageId, selectedTool, selectionMode === "preset" ? presetId : undefined),
    );
    toast.success(
      `${selectedImageIds.length} image${selectedImageIds.length === 1 ? "" : "s"} added to the queue.`,
    );
    setSelectedImageIds([]);
  }

  return (
    <AppShell
      title="Bulk & Queue"
      description="Select a project, prepare a batch, and monitor demo processing progress."
      actions={
        <Button variant="outline" asChild>
          <Link to="/projects">
            <Images className="mr-2 h-4 w-4" /> Projects
          </Link>
        </Button>
      }
    >
      <div className="space-y-6">
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            label="Images used"
            value={`${formatNumber(usage.imagesProcessed)} / ${formatNumber(usage.imageQuota)}`}
          />
          <SummaryCard
            label="Remaining"
            value={formatNumber(Math.max(usage.imageQuota - usage.imagesProcessed, 0))}
          />
          <SummaryCard label="Active jobs" value={formatNumber(activeJobs.length)} />
          <SummaryCard label="Completed jobs" value={formatNumber(completedJobs.length)} />
        </section>

        <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <Card>
            <CardHeader>
              <CardTitle>Prepare a batch</CardTitle>
              <CardDescription>Images remain scoped to the selected project.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {projects.length ? (
                <div className="space-y-2">
                  <label className="text-sm font-medium" htmlFor="bulk-project">
                    Project
                  </label>
                  <Select value={projectId} onValueChange={changeProject}>
                    <SelectTrigger id="bulk-project">
                      <SelectValue placeholder="Choose a project" />
                    </SelectTrigger>
                    <SelectContent>
                      {projects.map((item) => (
                        <SelectItem key={item.id} value={item.id}>
                          {item.name} · {item.imageIds.length} images
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <EmptyState
                  title="No projects yet"
                  detail="Create a project before preparing a batch."
                  action={
                    <Button asChild>
                      <Link to="/projects">Create Project</Link>
                    </Button>
                  }
                />
              )}

              {project && !projectImages.length ? (
                <EmptyState
                  title="No images in this project"
                  detail="Upload images from the Dashboard or Project Editor first."
                  action={
                    <Button asChild>
                      <Link
                        to={`/projects/${project.id}` as "/projects/$projectId"}
                        params={{ projectId: project.id }}
                      >
                        <Upload className="mr-2 h-4 w-4" /> Open Project
                      </Link>
                    </Button>
                  }
                />
              ) : null}

              {projectImages.length ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm text-muted-foreground">
                      {selectedImageIds.length} selected
                    </span>
                    <div className="flex gap-2">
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
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {projectImages.map((image) => (
                      <button
                        key={image.id}
                        type="button"
                        onClick={() => toggleImage(image.id)}
                        className={`overflow-hidden rounded-lg border text-left ${selectedImageIds.includes(image.id) ? "border-primary ring-1 ring-primary" : "border-border hover:bg-muted/50"}`}
                      >
                        <div className="relative aspect-video bg-muted">
                          <DemoRenderImage
                            src={image.editedSrc ?? image.src}
                            alt={image.name}
                            render={image.demoRender}
                            className="h-full w-full"
                          />
                          {selectedImageIds.includes(image.id) ? (
                            <span className="absolute left-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-primary text-primary-foreground">
                              <Check className="h-4 w-4" />
                            </span>
                          ) : null}
                        </div>
                        <div className="p-3">
                          <p className="truncate text-sm font-medium">{image.name}</p>
                          <p className="text-xs text-muted-foreground">{image.format}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </>
              ) : null}
            </CardContent>
          </Card>

          <Card className="h-fit">
            <CardHeader>
              <CardTitle>Processing setup</CardTitle>
              <CardDescription>
                Auto Enhance uses the local Python backend; other bulk tools remain simulated.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant={selectionMode === "tool" ? "default" : "outline"}
                  onClick={() => setSelectionMode("tool")}
                >
                  Tool
                </Button>
                <Button
                  variant={selectionMode === "preset" ? "default" : "outline"}
                  onClick={() => setSelectionMode("preset")}
                >
                  Preset
                </Button>
              </div>
              {selectionMode === "tool" ? (
                <Select value={toolId} onValueChange={(value) => setToolId(value as ToolId)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TOOLS.map((tool) => (
                      <SelectItem
                        key={tool.id}
                        value={tool.id}
                        disabled={tool.id === "object-removal"}
                      >
                        {tool.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Select value={presetId} onValueChange={setPresetId}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PRESETS.map((preset) => (
                      <SelectItem key={preset.id} value={preset.id}>
                        {preset.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              <p className="text-xs text-muted-foreground">
                {selectionMode === "preset"
                  ? selectedPreset?.description
                  : toolId === "object-removal"
                    ? "Object Removal requires a per-image brush mask; use the Project Editor."
                    : TOOLS.find((tool) => tool.id === toolId)?.description}
              </p>
              <Button
                className="w-full"
                onClick={addToQueue}
                disabled={!projectImages.length || !selectedImageIds.length}
              >
                <Play className="mr-2 h-4 w-4" /> Add to Queue
              </Button>
            </CardContent>
          </Card>
        </section>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Processing queue</CardTitle>
              <CardDescription>Jobs for {project?.name ?? "the selected project"}.</CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => store.clearCompletedJobs()}
              disabled={!jobs.some((job) => job.status === "completed")}
            >
              <Trash2 className="mr-2 h-4 w-4" /> Clear Completed
            </Button>
          </CardHeader>
          <CardContent>
            {projectJobs.length ? (
              <QueueTable
                jobs={projectJobs}
                images={images}
                projects={projects}
                onRetry={(id) => store.retryJob(id)}
                onOpen={(projectId) =>
                  void navigate({ to: "/projects/$projectId", params: { projectId } })
                }
              />
            ) : (
              <EmptyState
                title="Queue is empty"
                detail="Select images and add a tool or preset to start demo processing."
              />
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}

function QueueTable({
  jobs,
  images,
  projects,
  onRetry,
  onOpen,
}: {
  jobs: ReturnType<typeof useAppState>["jobs"];
  images: ReturnType<typeof useAppState>["images"];
  projects: ReturnType<typeof useAppState>["projects"];
  onRetry: (id: string) => void;
  onOpen: (projectId: string) => void;
}) {
  return (
    <div className="space-y-3">
      {jobs.map((job) => {
        const image = images.find((item) => item.id === job.imageId);
        const project = projects.find((item) => item.id === job.projectId);
        return (
          <div
            key={job.id}
            className="grid gap-3 rounded-lg border border-border p-3 md:grid-cols-[3rem_minmax(0,1fr)_10rem_8rem_auto] md:items-center"
          >
            <img
              src={image?.editedSrc ?? image?.src}
              alt=""
              className="h-12 w-16 rounded object-cover"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{job.imageName}</p>
              <button
                type="button"
                onClick={() => onOpen(job.projectId)}
                className="flex items-center text-xs text-muted-foreground hover:text-foreground"
              >
                {project?.name ?? "Unknown project"}
                <ChevronRight className="h-3 w-3" />
              </button>
              {job.status === "failed" && job.message ? (
                <p className="mt-1 text-xs text-destructive" role="alert">
                  {job.message}
                </p>
              ) : null}
            </div>
            <div className="text-sm">
              {job.presetId
                ? (PRESETS.find((preset) => preset.id === job.presetId)?.label ?? job.presetId)
                : (TOOLS.find((tool) => tool.id === job.tool)?.label ?? job.tool)}
            </div>
            <div className="space-y-2">
              <StatusBadge status={job.status} />
              {job.status === "queued" || job.status === "processing" ? (
                <Progress value={job.progress} />
              ) : null}
            </div>
            <div>
              {job.status === "failed" ? (
                <Button variant="outline" size="sm" onClick={() => onRetry(job.id)}>
                  <RotateCcw className="mr-2 h-4 w-4" /> Retry
                </Button>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardDescription>{label}</CardDescription>
        <CardTitle className="font-display text-2xl">{value}</CardTitle>
      </CardHeader>
    </Card>
  );
}

function EmptyState({
  title,
  detail,
  action,
}: {
  title: string;
  detail: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="grid min-h-32 place-items-center rounded-lg border border-dashed border-border p-6 text-center">
      <div>
        <p className="font-medium">{title}</p>
        <p className="mt-1 text-sm text-muted-foreground">{detail}</p>
        {action ? <div className="mt-4">{action}</div> : null}
      </div>
    </div>
  );
}
