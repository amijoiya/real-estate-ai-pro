import { useCallback, useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

interface Props {
  beforeSrc: string;
  afterSrc: string;
  orientation?: "horizontal" | "vertical";
  className?: string;
  beforeLabel?: string;
  afterLabel?: string;
  afterStyle?: React.CSSProperties;
  overlay?: { background: string; opacity: number } | null;
}

export function BeforeAfterSlider({
  beforeSrc,
  afterSrc,
  orientation = "horizontal",
  className,
  beforeLabel = "Before",
  afterLabel = "After",
  afterStyle,
  overlay,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState(50);
  const [dragging, setDragging] = useState(false);
  const vertical = orientation === "vertical";

  const move = useCallback(
    (clientX: number, clientY: number) => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const raw = vertical
        ? ((clientY - rect.top) / rect.height) * 100
        : ((clientX - rect.left) / rect.width) * 100;
      setPos(Math.min(100, Math.max(0, raw)));
    },
    [vertical],
  );

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: PointerEvent) => move(e.clientX, e.clientY);
    const onUp = () => setDragging(false);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [dragging, move]);

  const clip = vertical
    ? `inset(${pos}% 0 0 0)`
    : `inset(0 0 0 ${pos}%)`;

  return (
    <div
      ref={ref}
      className={cn(
        "relative select-none overflow-hidden rounded-xl border border-border bg-muted",
        vertical ? "cursor-ns-resize" : "cursor-ew-resize",
        className,
      )}
      onPointerDown={(e) => {
        setDragging(true);
        move(e.clientX, e.clientY);
      }}
      role="group"
      aria-label="Before and after comparison"
    >
      <img
        src={beforeSrc}
        alt={beforeLabel}
        className="pointer-events-none h-full w-full object-cover"
        draggable={false}
      />
      <div className="absolute inset-0" style={{ clipPath: clip }}>
        <img
          src={afterSrc}
          alt={afterLabel}
          className="pointer-events-none h-full w-full object-cover"
          style={afterStyle}
          draggable={false}
        />
        {overlay ? (
          <div
            className="pointer-events-none absolute inset-0 mix-blend-soft-light"
            style={{ background: overlay.background, opacity: overlay.opacity }}
          />
        ) : null}
      </div>

      <div
        className="pointer-events-none absolute bg-primary/90 shadow-[0_0_20px_rgba(0,0,0,0.6)]"
        style={
          vertical
            ? { left: 0, right: 0, top: `${pos}%`, height: 2 }
            : { top: 0, bottom: 0, left: `${pos}%`, width: 2 }
        }
      />
      <div
        className="pointer-events-none absolute grid h-9 w-9 place-items-center rounded-full border-2 border-primary bg-background/90 text-primary"
        style={
          vertical
            ? { left: "50%", top: `${pos}%`, transform: "translate(-50%,-50%)" }
            : { top: "50%", left: `${pos}%`, transform: "translate(-50%,-50%)" }
        }
      >
        <span className={cn("text-xs font-semibold", vertical && "rotate-90")}>⇄</span>
      </div>

      <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-background/75 px-3 py-1 text-xs font-medium uppercase tracking-wide text-muted-foreground backdrop-blur">
        {beforeLabel}
      </span>
      <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-primary/90 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary-foreground">
        {afterLabel}
      </span>
    </div>
  );
}
