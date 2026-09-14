# PIXORA AI — Professional AI Real Estate Photo Editing

A premium, front-end-complete SaaS platform with a clearly labelled demo processing mode. Every AI action runs through one swappable service layer, so real providers can be plugged in later without touching the UI.

## What gets built

**Public site**
- Landing page: hero with "Start Editing" / "View Demo", draggable before/after comparison, feature sections (AI Enhance, Sky Replacement, Day-to-Dusk, Virtual Staging, Bulk Processing), pricing tiers (Free, Starter, Pro, Business, Enterprise), FAQ accordion, footer.
- Auth screens: log in, sign up, forgot password, Google button placeholder — wired to a single auth module ready for real accounts later.

**App**
- Dashboard: overview cards (images processed, storage used, active projects, jobs processing/completed/failed), recent projects, quick actions.
- Projects: create / rename / delete, status badges (Draft, Uploading, Processing, Completed, Failed), grid and table views, batch download.
- Uploader: drag-and-drop for JPEG/PNG/TIFF plus RAW (DNG, CR2, NEF, ARW), progress, thumbnails, file details. RAW decoding is behind its own connector module.
- Editor: zoom / pan / fullscreen canvas with horizontal and vertical before/after split. Left tool rail: Auto Enhance, HDR, Exposure, Lens & Perspective, Sky Replacement, Object/Reflection Removal, Twilight, Virtual Staging, TV Screen Replacement, Privacy Blur. Contextual controls — sky library (Clear Blue, Sunset, Golden Hour, Twilight, Dawn), staging room + style pickers, dusk sliders. Right panel: presets, intensity, apply, regenerate, reset.
- Bulk queue: multi-select images, apply a preset to all, live simulated queue with progress bars, status breakdown, quality-check review.
- Storage & usage: breakdown by originals / edited / RAW, monthly quota bars, API usage stats.
- Subscription page: interactive plan selection, payment-ready structure.
- Admin: metrics, user management, job queue monitor, AI provider settings (Provider A / Provider B / Custom), system logs.

**Design direction**
Dark, editorial, photography-first: near-black surfaces, warm amber accent, large imagery, tight typographic hierarchy. Generated architectural photography for demo assets. Toast feedback on every action. Responsive across desktop, tablet, mobile.

## Technical notes

- Routes: `/`, `/auth/*`, `/dashboard`, `/projects`, `/projects/$id`, `/editor/$imageId`, `/bulk`, `/storage`, `/pricing`, `/admin/*`. Each page gets its own title and description.
- `src/services/aiProcessingService.ts` — single interface (`enhance`, `replaceSky`, `stage`, `toDusk`, …) with a `demoProvider` implementation using CSS/canvas filters and timed jobs. Swapping providers is one registry entry.
- `src/services/rawConnector.ts`, `src/services/storageService.ts` — stubs with the same swap pattern, sized for object storage.
- Local state via a small store + React Query; data is in-memory/persisted locally so the whole product is explorable without accounts.
- shadcn/ui components, semantic design tokens in `src/styles.css` — no hardcoded colours.

## Not included yet

Real accounts, real payments, real image storage, and real AI models require a backend. The UI and service layer are shaped so those can be connected in a follow-up without rework.

## Build order

1. Design tokens + generated photography assets
2. Landing page + pricing + FAQ
3. Auth screens
4. App shell, dashboard, projects
5. Uploader + editor
6. Bulk queue, storage, subscription
7. Admin, polish pass, responsive QA
