import { Eraser, Loader2, RotateCcw } from "lucide-react";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

const MAX_MASK_PIXELS = 40_000_000;

interface Props {
  imageSrc: string;
  originalAvailable: boolean;
  isRaw: boolean;
  originalWidth: number;
  originalHeight: number;
  isProcessing: boolean;
  onApply: (mask: Blob) => void;
}

export function ObjectRemovalEditor({
  imageSrc,
  originalAvailable,
  isRaw,
  originalWidth,
  originalHeight,
  isProcessing,
  onApply,
}: Props) {
  const imageRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const [brushSize, setBrushSize] = useState(32);
  const [maskReady, setMaskReady] = useState(false);
  const [hasMask, setHasMask] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function initializeMask() {
    const image = imageRef.current;
    const canvas = canvasRef.current;
    if (!image || !canvas || !image.naturalWidth || !image.naturalHeight) return;

    const width = isRaw && originalWidth > 0 ? originalWidth : image.naturalWidth;
    const height = isRaw && originalHeight > 0 ? originalHeight : image.naturalHeight;
    if (width * height > MAX_MASK_PIXELS) {
      setMaskReady(false);
      setError("This image exceeds the 40-megapixel limit for local Object Removal.");
      return;
    }

    const sourceRatio = width / height;
    const previewRatio = image.naturalWidth / image.naturalHeight;
    if (Math.abs(sourceRatio / previewRatio - 1) > 0.01) {
      setMaskReady(false);
      setError(
        "The preview proportions do not match the original image, so a safe mask cannot be created.",
      );
      return;
    }

    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) {
      setMaskReady(false);
      setError("Your browser could not create the removal mask.");
      return;
    }
    context.clearRect(0, 0, width, height);
    setHasMask(false);
    setError("");
    setMaskReady(true);
  }

  function pointForEvent(event: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const x = Math.max(
      0,
      Math.min(canvas.width, ((event.clientX - rect.left) / rect.width) * canvas.width),
    );
    const y = Math.max(
      0,
      Math.min(canvas.height, ((event.clientY - rect.top) / rect.height) * canvas.height),
    );
    return { x, y, scale: canvas.width / rect.width };
  }

  function paintPoint(x: number, y: number, scale: number) {
    const context = canvasRef.current?.getContext("2d");
    if (!context) return;
    context.fillStyle = "rgba(255, 48, 96, 1)";
    context.beginPath();
    context.arc(x, y, (brushSize * scale) / 2, 0, Math.PI * 2);
    context.fill();
    setHasMask(true);
  }

  function startPainting(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!maskReady || isProcessing || submitting) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    drawingRef.current = true;
    const point = pointForEvent(event);
    if (point) {
      paintPoint(point.x, point.y, point.scale);
      lastPointRef.current = point;
    }
  }

  function continuePainting(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    const point = pointForEvent(event);
    const previous = lastPointRef.current;
    const context = canvasRef.current?.getContext("2d");
    if (!point || !previous || !context) return;

    context.strokeStyle = "rgba(255, 48, 96, 1)";
    context.lineWidth = brushSize * point.scale;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.beginPath();
    context.moveTo(previous.x, previous.y);
    context.lineTo(point.x, point.y);
    context.stroke();
    lastPointRef.current = point;
    setHasMask(true);
  }

  function stopPainting() {
    drawingRef.current = false;
    lastPointRef.current = null;
  }

  function clearMask() {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (canvas && context) context.clearRect(0, 0, canvas.width, canvas.height);
    setHasMask(false);
    setError("");
  }

  function applyMask() {
    const canvas = canvasRef.current;
    if (!canvas || !hasMask || isProcessing || submitting) {
      if (!hasMask) setError("Paint over the object you want to remove first.");
      return;
    }
    setSubmitting(true);
    canvas.toBlob((mask) => {
      setSubmitting(false);
      if (!mask || !mask.size) {
        setError("Could not encode the painted area as a PNG mask.");
        return;
      }
      setError("");
      onApply(mask);
    }, "image/png");
  }

  if (!originalAvailable) {
    return (
      <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm">
        The original file is unavailable. Re-upload this image before using Object Removal.
      </div>
    );
  }

  return (
    <section className="space-y-4 rounded-lg border border-border p-4">
      <div>
        <h3 className="font-medium">Object Removal</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Paint over the object you want to remove, then apply. Processing runs locally with OpenCV.
          Smaller selections usually produce cleaner inpainting.
        </p>
      </div>

      <div className="flex max-h-[65vh] min-h-48 items-center justify-center overflow-hidden rounded-lg bg-muted p-2">
        <div className="relative inline-block max-h-[62vh] max-w-full">
          <img
            ref={imageRef}
            src={imageSrc}
            alt="Original image to mark for object removal"
            className="block max-h-[62vh] max-w-full object-contain"
            onLoad={initializeMask}
            onError={() => {
              setMaskReady(false);
              setError("Could not load the image preview. Re-upload the image and try again.");
            }}
          />
          <canvas
            ref={canvasRef}
            aria-label="Paint over the object to remove"
            className="absolute inset-0 h-full w-full touch-none opacity-60"
            style={{ cursor: isProcessing ? "wait" : "crosshair" }}
            onPointerDown={startPainting}
            onPointerMove={continuePainting}
            onPointerUp={stopPainting}
            onPointerCancel={stopPainting}
            onLostPointerCapture={stopPainting}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <div className="min-w-52 flex-1 space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="object-removal-brush">Brush size</Label>
            <span className="text-xs text-muted-foreground">{brushSize}px</span>
          </div>
          <input
            id="object-removal-brush"
            type="range"
            min="8"
            max="80"
            step="2"
            value={brushSize}
            onChange={(event) => setBrushSize(Number(event.target.value))}
            className="w-full accent-primary"
            disabled={isProcessing || submitting}
          />
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={clearMask}
          disabled={!hasMask || isProcessing || submitting}
        >
          <RotateCcw className="mr-2 h-4 w-4" /> Clear mask
        </Button>
        <Button
          type="button"
          onClick={applyMask}
          disabled={!maskReady || !hasMask || isProcessing || submitting}
        >
          {isProcessing || submitting ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Eraser className="mr-2 h-4 w-4" />
          )}
          {isProcessing ? "Removing object..." : submitting ? "Preparing mask..." : "Apply removal"}
        </Button>
      </div>

      {!maskReady && !error ? (
        <p className="text-sm text-muted-foreground">
          Loading image and preparing the full-resolution mask...
        </p>
      ) : null}
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}
