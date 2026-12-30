import { Link, Outlet, createFileRoute, useNavigate, useRouterState } from "@tanstack/react-router";
import { AlertTriangle, FolderPlus, Images, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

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
import { formatNumber, relativeTime } from "@/lib/format";
import { store, useAppState } from "@/store/appStore";

export const Route = createFileRoute("/projects")({
  head: () => ({
    meta: [
      { title: "Projects — PIXORA AI" },
      {
        name: "description",
        content: "Manage your real-estate shoots, uploaded images, and editing progress.",
      },
    ],
  }),
  component: ProjectsPage,
});

function ProjectsPage() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const navigate = useNavigate();
  const { projects, images, jobs } = useAppState();
  const [createOpen, setCreateOpen] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [renameProjectId, setRenameProjectId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [deleteProjectId, setDeleteProjectId] = useState<string | null>(null);

  const renameProject = projects.find((project) => project.id === renameProjectId);
  const deleteProject = projects.find((project) => project.id === deleteProjectId);
  const activeJobs = jobs.filter((job) => job.status === "queued" || job.status === "processing");
  const completedJobs = jobs.filter((job) => job.status === "completed");

  if (pathname !== "/projects") return <Outlet />;

  function submitCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = projectName.trim();
    if (!name) {
      toast.error("Enter a project name.");
      return;
    }
    const project = store.createProject(name);
    setProjectName("");
    setCreateOpen(false);
    toast.success(`Created ${project.name}.`);
  }

  function openRename(projectId: string) {
    const project = projects.find((item) => item.id === projectId);
    if (!project) return;
    setRenameProjectId(project.id);
    setRenameValue(project.name);
  }

  function submitRename(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = renameValue.trim();
    if (!renameProject || !name) {
      toast.error("Enter a project name.");
      return;
    }
    store.renameProject(renameProject.id, name);
    setRenameProjectId(null);
    setRenameValue("");
    toast.success("Project renamed.");
  }

  function confirmDelete() {
    if (!deleteProject) return;
    store.deleteProject(deleteProject.id);
    setDeleteProjectId(null);
    toast.success(`${deleteProject.name} deleted.`);
  }

  return (
    <AppShell
      title="Projects"
      description="Manage your real-estate shoots, uploaded images, and editing progress."
      actions={
        <Button onClick={() => setCreateOpen(true)}>
          <FolderPlus className="mr-2 h-4 w-4" /> Create Project
        </Button>
      }
    >
      <div className="space-y-6">
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard label="Total projects" value={formatNumber(projects.length)} />
          <SummaryCard label="Total images" value={formatNumber(images.length)} />
          <SummaryCard label="Active jobs" value={formatNumber(activeJobs.length)} />
          <SummaryCard label="Completed jobs" value={formatNumber(completedJobs.length)} />
        </section>

        {projects.length ? (
          <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {projects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                imageCount={project.imageIds.length}
                onOpen={() =>
                  void navigate({ to: "/projects/$projectId", params: { projectId: project.id } })
                }
                onRename={() => openRename(project.id)}
                onDelete={() => setDeleteProjectId(project.id)}
              />
            ))}
          </section>
        ) : (
          <Card>
            <CardContent className="grid min-h-72 place-items-center p-8 text-center">
              <div>
                <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-primary/15 text-primary">
                  <Images className="h-6 w-6" />
                </span>
                <h2 className="mt-4 font-display text-xl font-semibold">No projects yet</h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                  Create a project for a property to organize uploads and track demo editing jobs.
                </p>
                <Button className="mt-5" onClick={() => setCreateOpen(true)}>
                  <Plus className="mr-2 h-4 w-4" /> Create Project
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create a project</DialogTitle>
            <DialogDescription>
              Give this property a name so you can keep its images together.
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={submitCreate}>
            <div className="space-y-2">
              <Label htmlFor="projects-project-name">Project name</Label>
              <Input
                id="projects-project-name"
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

      <Dialog
        open={Boolean(renameProject)}
        onOpenChange={(open) => !open && setRenameProjectId(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename project</DialogTitle>
            <DialogDescription>Update the name used for this property shoot.</DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={submitRename}>
            <div className="space-y-2">
              <Label htmlFor="rename-project-name">Project name</Label>
              <Input
                id="rename-project-name"
                value={renameValue}
                onChange={(event) => setRenameValue(event.target.value)}
                autoFocus
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRenameProjectId(null)}>
                Cancel
              </Button>
              <Button type="submit">Save name</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(deleteProject)}
        onOpenChange={(open) => !open && setDeleteProjectId(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete project?</DialogTitle>
            <DialogDescription>
              This will remove {deleteProject?.name} and its image records from the demo store.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            This action cannot be undone in the current session.
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteProjectId(null)}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" onClick={confirmDelete}>
              Delete project
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

function ProjectCard({
  project,
  imageCount,
  onOpen,
  onRename,
  onDelete,
}: {
  project: {
    id: string;
    name: string;
    status: "draft" | "uploading" | "processing" | "completed" | "failed";
    updatedAt: string;
    coverSrc: string;
  };
  imageCount: number;
  onOpen: () => void;
  onRename: () => void;
  onDelete: () => void;
}) {
  return (
    <Card className="overflow-hidden">
      <div className="relative aspect-video bg-muted">
        <img src={project.coverSrc} alt="" className="h-full w-full object-cover" />
        <div className="absolute right-3 top-3">
          <StatusBadge status={project.status} />
        </div>
      </div>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <CardTitle className="truncate">{project.name}</CardTitle>
            <CardDescription className="mt-1">
              {imageCount} image{imageCount === 1 ? "" : "s"} · updated{" "}
              {relativeTime(project.updatedAt)}
            </CardDescription>
          </div>
          <div className="flex shrink-0 gap-1">
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Rename ${project.name}`}
              onClick={onRename}
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Delete ${project.name}`}
              onClick={onDelete}
            >
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex gap-2">
        <Button className="flex-1" onClick={onOpen}>
          Open Project
        </Button>
        <Button variant="outline" asChild>
          <Link to="/dashboard">
            <Upload className="h-4 w-4" />
            <span className="sr-only">Upload images</span>
          </Link>
        </Button>
      </CardContent>
    </Card>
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
