import type { CSSProperties } from "react";

import type { DemoRenderMetadata } from "@/services/types";

export function DemoRenderImage({
  src,
  alt,
  render,
  className,
}: {
  src: string;
  alt: string;
  render?: DemoRenderMetadata | undefined;
  className?: string;
}) {
  const imageSrc = render?.replacementSrc ?? src;
  const imageStyle: CSSProperties | undefined = render?.filter
    ? { filter: render.filter }
    : undefined;

  return (
    <div className={`relative overflow-hidden bg-muted ${className ?? ""}`}>
      <img src={imageSrc} alt={alt} className="h-full w-full object-cover" style={imageStyle} />
      {render?.overlay ? (
        <div
          className="pointer-events-none absolute inset-0 mix-blend-soft-light"
          style={{ background: render.overlay, opacity: render.overlayOpacity ?? 1 }}
        />
      ) : null}
    </div>
  );
}
