import { Link, createFileRoute } from "@tanstack/react-router";
import { Cloud, Database, HardDrive, Image, Images, TriangleAlert } from "lucide-react";

import { AppShell } from "@/components/app/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatBytes, formatNumber, relativeTime } from "@/lib/format";
import { rawConnector } from "@/services/rawConnector";
import { storage } from "@/services/storageService";
import { useAppState } from "@/store/appStore";

export const Route = createFileRoute("/storage")({
  head: () => ({
    meta: [
      { title: "Storage & Usage — PIXORA AI" },
      {
        name: "description",
        content: "Review storage buckets, quotas, and uploaded real-estate assets.",
      },
    ],
  }),
  component: StoragePage,
});

function StoragePage() {
  const { projects, images, usage } = useAppState();
  const storageUsed = usage.storageOriginals + usage.storageEdited + usage.storageRaw;
  const storageRemaining = Math.max(usage.storageQuota - storageUsed, 0);
  const imagesRemaining = Math.max(usage.imageQuota - usage.imagesProcessed, 0);
  const apiRemaining = Math.max(usage.apiQuota - usage.apiCalls, 0);
  const recentImages = [...images]
    .sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime())
    .slice(0, 8);
  const projectRows = projects.map((project) => {
    const projectImages = images.filter((image) => image.projectId === project.id);
    return {
      project,
      images: projectImages,
      bytes: projectImages.reduce((total, image) => total + image.bytes, 0),
      rawCount: projectImages.filter((image) => image.isRaw).length,
      editedCount: projectImages.filter((image) => Boolean(image.editedSrc)).length,
    };
  });

  return (
    <AppShell
      title="Storage & Usage"
      description="Review your in-browser storage, quotas, and uploaded assets."
      actions={
        <Button variant="outline" asChild>
          <Link to="/dashboard">
            <Image className="mr-2 h-4 w-4" /> Upload Images
          </Link>
        </Button>
      }
    >
      <div className="space-y-6">
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard label="Current plan" value={usage.plan} detail="Demo subscription state" />
          <SummaryCard
            label="Storage used"
            value={formatBytes(storageUsed)}
            detail={`${formatBytes(storageRemaining)} remaining`}
          />
          <SummaryCard
            label="Images processed"
            value={formatNumber(usage.imagesProcessed)}
            detail={`${formatNumber(imagesRemaining)} remaining`}
          />
          <SummaryCard
            label="API usage"
            value={formatNumber(usage.apiCalls)}
            detail={`${formatNumber(apiRemaining)} calls remaining`}
          />
        </section>

        <section className="grid gap-6 lg:grid-cols-3">
          <QuotaCard
            label="Storage quota"
            used={storageUsed}
            quota={usage.storageQuota}
            format="bytes"
          />
          <QuotaCard
            label="Monthly image quota"
            used={usage.imagesProcessed}
            quota={usage.imageQuota}
            format="number"
          />
          <QuotaCard
            label="API quota"
            used={usage.apiCalls}
            quota={usage.apiQuota}
            format="number"
          />
        </section>

        <section className="grid gap-6 lg:grid-cols-3">
          <StorageBucketCard
            label="Originals"
            icon={<Images className="h-5 w-5" />}
            bytes={usage.storageOriginals}
            total={storageUsed}
          />
          <StorageBucketCard
            label="Edited"
            icon={<Image className="h-5 w-5" />}
            bytes={usage.storageEdited}
            total={storageUsed}
          />
          <StorageBucketCard
            label="RAW"
            icon={<Database className="h-5 w-5" />}
            bytes={usage.storageRaw}
            total={storageUsed}
            warning="RAW previews are not decoded in demo mode."
          />
        </section>

        <section className="grid min-w-0 gap-6 xl:grid-cols-[1.25fr_0.75fr]">
          <Card className="min-w-0">
            <CardHeader>
              <CardTitle>Project storage breakdown</CardTitle>
              <CardDescription>
                Derived from the current in-memory projects and image records.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {projectRows.length ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Project</TableHead>
                      <TableHead>Images</TableHead>
                      <TableHead>Storage</TableHead>
                      <TableHead>Assets</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {projectRows.map(
                      ({ project, images: projectImages, bytes, rawCount, editedCount }) => (
                        <TableRow key={project.id}>
                          <TableCell>
                            <Link
                              className="font-medium hover:text-primary"
                              to="/projects/$projectId"
                              params={{ projectId: project.id }}
                            >
                              {project.name}
                            </Link>
                          </TableCell>
                          <TableCell>{projectImages.length}</TableCell>
                          <TableCell>{formatBytes(bytes)}</TableCell>
                          <TableCell className="text-muted-foreground">
                            {editedCount} edited · {rawCount} RAW
                          </TableCell>
                          <TableCell>
                            <StatusBadge status={project.status} />
                          </TableCell>
                        </TableRow>
                      ),
                    )}
                  </TableBody>
                </Table>
              ) : (
                <EmptyState
                  title="No projects yet"
                  detail="Create a project to see its storage inventory here."
                  action={
                    <Button asChild>
                      <Link to="/projects">Open Projects</Link>
                    </Button>
                  }
                />
              )}
            </CardContent>
          </Card>

          <Card className="min-w-0">
            <CardHeader>
              <CardTitle>Demo environment</CardTitle>
              <CardDescription>Current drivers and persistence limits.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <EnvironmentRow
                icon={<HardDrive className="h-4 w-4" />}
                label="Storage driver"
                value={storage().label}
              />
              <EnvironmentRow
                icon={<Database className="h-4 w-4" />}
                label="RAW connector"
                value={rawConnector().label}
              />
              <EnvironmentRow
                icon={<Cloud className="h-4 w-4" />}
                label="Cloud persistence"
                value="Not connected"
              />
              <div className="rounded-lg border border-warning/30 bg-warning/5 p-3 text-sm text-warning">
                <div className="flex items-start gap-2">
                  <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    Demo/in-browser storage resets on page refresh. RAW decoding and cloud
                    persistence require future production drivers.
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        <Card>
          <CardHeader>
            <CardTitle>Recent uploaded assets</CardTitle>
            <CardDescription>Latest image records from the current demo session.</CardDescription>
          </CardHeader>
          <CardContent>
            {recentImages.length ? (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {recentImages.map((image) => {
                  const project = projects.find((item) => item.id === image.projectId);
                  return (
                    <AssetCard
                      key={image.id}
                      image={image}
                      projectName={project?.name ?? "Unknown project"}
                    />
                  );
                })}
              </div>
            ) : (
              <EmptyState
                title="No uploaded assets"
                detail="Upload an image from the Dashboard to see it here."
                action={
                  <Button asChild>
                    <Link to="/dashboard">Upload Images</Link>
                  </Button>
                }
              />
            )}
          </CardContent>
        </Card>
      </div>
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

function QuotaCard({
  label,
  used,
  quota,
  format,
}: {
  label: string;
  used: number;
  quota: number;
  format: "bytes" | "number";
}) {
  const percentage = quota ? Math.min((used / quota) * 100, 100) : 0;
  const formatValue = (value: number) =>
    format === "bytes" ? formatBytes(value) : formatNumber(value);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{label}</CardTitle>
        <CardDescription>
          {formatValue(used)} of {formatValue(quota)}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>{percentage.toFixed(1)}% used</span>
          <span>{formatValue(Math.max(quota - used, 0))} left</span>
        </div>
        <Progress value={percentage} />
      </CardContent>
    </Card>
  );
}

function StorageBucketCard({
  label,
  icon,
  bytes,
  total,
  warning,
}: {
  label: string;
  icon: React.ReactNode;
  bytes: number;
  total: number;
  warning?: string;
}) {
  const percentage = total ? (bytes / total) * 100 : 0;
  return (
    <Card>
      <CardHeader className="flex-row items-center gap-3 space-y-0">
        <span className="grid h-10 w-10 place-items-center rounded-lg bg-primary/15 text-primary">
          {icon}
        </span>
        <div>
          <CardTitle className="text-base">{label}</CardTitle>
          <CardDescription>{formatBytes(bytes)}</CardDescription>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        <Progress value={percentage} />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>{percentage.toFixed(1)}% of used storage</span>
          {warning ? <span className="text-warning">Demo limited</span> : null}
        </div>
      </CardContent>
    </Card>
  );
}

function EnvironmentRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border p-3">
      <span className="text-primary">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{label}</span>
        <span className="block truncate text-xs text-muted-foreground">{value}</span>
      </span>
      <Badge variant="secondary">Demo</Badge>
    </div>
  );
}

function AssetCard({
  image,
  projectName,
}: {
  image: ReturnType<typeof useAppState>["images"][number];
  projectName: string;
}) {
  return (
    <Card className="overflow-hidden">
      <div className="relative aspect-video bg-muted">
        <img src={image.src} alt={image.name} className="h-full w-full object-cover" />
        {image.isRaw ? <Badge className="absolute left-2 top-2">RAW</Badge> : null}
      </div>
      <CardContent className="space-y-2 p-4">
        <p className="truncate text-sm font-medium" title={image.name}>
          {image.name}
        </p>
        <p className="truncate text-xs text-muted-foreground" title={projectName}>
          {projectName}
        </p>
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="outline">{image.format}</Badge>
          <Badge variant={image.editedSrc ? "default" : "secondary"}>
            {image.editedSrc ? "Edited" : "Original"}
          </Badge>
          <span className="self-center text-xs text-muted-foreground">
            {formatBytes(image.bytes)} · {relativeTime(image.createdAt)}
          </span>
        </div>
        {image.isRaw ? (
          <p className="text-xs text-warning">RAW preview unavailable in demo mode.</p>
        ) : null}
      </CardContent>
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
