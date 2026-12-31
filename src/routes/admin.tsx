import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Database,
  FolderKanban,
  HardDrive,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Server,
  Shield,
  Sparkles,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { AppShell } from "@/components/app/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatNumber } from "@/lib/format";
import { TOOLS, type ToolId } from "@/services/types";
import { useAppState } from "@/store/appStore";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin Overview — PIXORA AI" },
      {
        name: "description",
        content: "Local and demo administrative overview for PIXORA AI.",
      },
    ],
  }),
  component: AdminPage,
});

type HealthState =
  | { status: "loading"; data: null; error: null }
  | { status: "online"; data: BackendHealth; error: null }
  | { status: "error"; data: null; error: string };

interface BackendHealth {
  status: string;
  service: string;
  mode: string;
}

const BACKEND_HEALTH_URL = "http://127.0.0.1:8000/api/health";

const LOCAL_FEATURES = new Set<ToolId>(["auto-enhance", "object-removal"]);

function AdminPage() {
  const { projects, images, jobs } = useAppState();
  const [health, setHealth] = useState<HealthState>({
    status: "loading",
    data: null,
    error: null,
  });

  const checkHealth = useCallback(async () => {
    setHealth({ status: "loading", data: null, error: null });
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 5000);

    try {
      const response = await fetch(BACKEND_HEALTH_URL, { signal: controller.signal });
      if (!response.ok) {
        throw new Error(`Health endpoint returned HTTP ${response.status}.`);
      }

      const data: unknown = await response.json();
      if (
        typeof data !== "object" ||
        data === null ||
        !("status" in data) ||
        typeof data.status !== "string" ||
        !("service" in data) ||
        typeof data.service !== "string" ||
        !("mode" in data) ||
        typeof data.mode !== "string"
      ) {
        throw new Error("Health endpoint returned an unexpected response.");
      }

      setHealth({ status: "online", data: data as BackendHealth, error: null });
    } catch (error) {
      const message =
        error instanceof DOMException && error.name === "AbortError"
          ? "Backend health check timed out."
          : error instanceof Error
            ? error.message
            : "Could not contact the local Python backend.";
      setHealth({ status: "error", data: null, error: message });
    } finally {
      window.clearTimeout(timeout);
    }
  }, []);

  useEffect(() => {
    void checkHealth();
  }, [checkHealth]);

  const activeJobs = jobs.filter(
    (job) => job.status === "queued" || job.status === "processing",
  ).length;
  const completedJobs = jobs.filter((job) => job.status === "completed").length;
  const failedJobs = jobs.filter((job) => job.status === "failed").length;
  const rawImages = images.filter((image) => image.isRaw).length;
  const editedImages = images.filter((image) => Boolean(image.editedSrc)).length;

  return (
    <AppShell
      title="Admin Overview"
      description="Local/demo administrative visibility — not a production-secure admin system."
      actions={
        <Button variant="outline" onClick={() => void checkHealth()} disabled={health.status === "loading"}>
          {health.status === "loading" ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="mr-2 h-4 w-4" />
          )}
          Refresh status
        </Button>
      }
    >
      <div className="space-y-6">
        <Card className="border-warning/30 bg-warning/5">
          <CardContent className="flex items-start gap-3 p-5">
            <Shield className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
            <div>
              <p className="font-semibold">Demo administrative overview</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Authentication is demo-only and this page does not grant privileged access.
                Project, image and job figures come from the current in-memory application state.
                No user-management or privileged mutation controls are provided.
              </p>
            </div>
          </CardContent>
        </Card>

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            icon={<FolderKanban className="h-5 w-5" />}
            label="Projects"
            value={formatNumber(projects.length)}
            detail="Current in-memory records"
          />
          <SummaryCard
            icon={<ImageIcon className="h-5 w-5" />}
            label="Image assets"
            value={formatNumber(images.length)}
            detail={`${formatNumber(rawImages)} RAW assets`}
          />
          <SummaryCard
            icon={<Activity className="h-5 w-5" />}
            label="Processing jobs"
            value={formatNumber(jobs.length)}
            detail={`${formatNumber(activeJobs)} active`}
          />
          <SummaryCard
            icon={<HardDrive className="h-5 w-5" />}
            label="Edited assets"
            value={formatNumber(editedImages)}
            detail="Assets with edited output"
          />
        </section>

        <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <CardTitle>Local backend health</CardTitle>
                  <CardDescription>
                    Live check against the existing FastAPI health endpoint.
                  </CardDescription>
                </div>
                <Server className="h-5 w-5 text-muted-foreground" />
              </div>
            </CardHeader>
            <CardContent>
              {health.status === "loading" ? (
                <StatusPanel
                  icon={<Loader2 className="h-5 w-5 animate-spin" />}
                  title="Checking local backend"
                  detail={BACKEND_HEALTH_URL}
                />
              ) : health.status === "online" ? (
                <div className="space-y-4">
                  <StatusPanel
                    icon={<CheckCircle2 className="h-5 w-5 text-success" />}
                    title="Backend online"
                    detail={`${health.data.service} · ${health.data.mode} mode`}
                    badge="Healthy"
                  />
                  <div className="grid gap-3 sm:grid-cols-3">
                    <InfoItem label="Status" value={health.data.status} />
                    <InfoItem label="Service" value={health.data.service} />
                    <InfoItem label="Mode" value={health.data.mode} />
                  </div>
                </div>
              ) : (
                <StatusPanel
                  icon={<XCircle className="h-5 w-5 text-destructive" />}
                  title="Backend unavailable"
                  detail={health.error}
                  badge="Error"
                />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Job status</CardTitle>
              <CardDescription>Derived from current in-memory job records.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-3 gap-3">
              <MiniStat label="Active" value={activeJobs} icon={<Clock3 className="h-4 w-4" />} />
              <MiniStat
                label="Completed"
                value={completedJobs}
                icon={<CheckCircle2 className="h-4 w-4 text-success" />}
              />
              <MiniStat
                label="Failed"
                value={failedJobs}
                icon={<XCircle className="h-4 w-4 text-destructive" />}
              />
            </CardContent>
          </Card>
        </section>

        <Card>
          <CardHeader>
            <CardTitle>Processing capabilities</CardTitle>
            <CardDescription>
              Actual implementation status from the processing service. Demo tools are not
              represented as real AI processing.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Feature</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Implementation</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {TOOLS.map((tool) => {
                  const local = LOCAL_FEATURES.has(tool.id);
                  return (
                    <TableRow key={tool.id}>
                      <TableCell>
                        <p className="font-medium">{tool.label}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{tool.description}</p>
                      </TableCell>
                      <TableCell>
                        <Badge variant={local ? "default" : "secondary"}>
                          {local ? "Working locally" : "Demo only"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {local
                          ? tool.id === "auto-enhance"
                            ? "FastAPI + local Python/Pillow"
                            : "FastAPI + local OpenCV inpainting"
                          : "Browser/demo preview simulation"}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {projects.length === 0 || jobs.length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>Current data availability</CardTitle>
              <CardDescription>
                Empty sections are shown honestly rather than filled with invented statistics.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              {projects.length === 0 ? <p>No project records are currently available.</p> : null}
              {jobs.length === 0 ? <p>No processing job records are currently available.</p> : null}
            </CardContent>
          </Card>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle>System limitations</CardTitle>
            <CardDescription>What this overview does and does not provide.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            <Limitation
              icon={<Database className="h-4 w-4" />}
              title="No persistent database"
              detail="Projects, images and jobs are currently in-memory demo/application state."
            />
            <Limitation
              icon={<Shield className="h-4 w-4" />}
              title="No production authorization"
              detail="Authentication is demo-only and no trusted admin role exists."
            />
            <Limitation
              icon={<Sparkles className="h-4 w-4" />}
              title="Demo tools are not real AI"
              detail="Only Auto Enhance and Object Removal are routed to live local processing."
            />
            <Limitation
              icon={<AlertTriangle className="h-4 w-4" />}
              title="No privileged mutations"
              detail="This page provides visibility only and exposes no user or system controls."
            />
          </CardContent>
        </Card>

        <div className="flex flex-wrap gap-2 text-sm">
          <Button variant="outline" asChild>
            <Link to="/dashboard">Open Dashboard</Link>
          </Button>
          <Button variant="ghost" asChild>
            <Link to="/projects">Open Projects</Link>
          </Button>
        </div>
      </div>
    </AppShell>
  );
}

function SummaryCard({
  icon,
  label,
  value,
  detail,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <span className="text-muted-foreground">{icon}</span>
        </div>
        <p className="mt-3 font-display text-3xl font-bold">{value}</p>
        <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
      </CardContent>
    </Card>
  );
}

function StatusPanel({
  icon,
  title,
  detail,
  badge,
}: {
  icon: React.ReactNode;
  title: string;
  detail: string;
  badge?: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-muted/30 p-4">
      <div className="flex items-start gap-3">
        <span className="mt-0.5">{icon}</span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-medium">{title}</p>
            {badge ? <Badge variant="outline">{badge}</Badge> : null}
          </div>
          <p className="mt-1 break-all text-sm text-muted-foreground">{detail}</p>
        </div>
      </div>
    </div>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 truncate text-sm font-medium">{value}</p>
    </div>
  );
}

function MiniStat({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-border p-3 text-center">
      <span className="mx-auto mb-2 flex justify-center">{icon}</span>
      <p className="font-display text-2xl font-bold">{formatNumber(value)}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

function Limitation({
  icon,
  title,
  detail,
}: {
  icon: React.ReactNode;
  title: string;
  detail: string;
}) {
  return (
    <div className="flex gap-3 rounded-lg border border-border p-4">
      <span className="mt-0.5 text-muted-foreground">{icon}</span>
      <div>
        <p className="text-sm font-medium">{title}</p>
        <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
      </div>
    </div>
  );
}
