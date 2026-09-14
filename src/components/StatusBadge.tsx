import { cn } from "@/lib/utils";
import type { JobStatus, ProjectStatus } from "@/services/types";

const STYLES: Record<string, string> = {
  draft: "bg-muted text-muted-foreground border-border",
  uploading: "bg-info/15 text-info border-info/30",
  queued: "bg-muted text-muted-foreground border-border",
  processing: "bg-warning/15 text-warning border-warning/30",
  completed: "bg-success/15 text-success border-success/30",
  failed: "bg-destructive/15 text-destructive border-destructive/30",
};

export function StatusBadge({
  status,
  className,
}: {
  status: ProjectStatus | JobStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize",
        STYLES[status],
        className,
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}
