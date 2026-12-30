# PIXORA AI --- Project Status & Technical Audit

**Audit date:** 24 December 2026\
**Project:** PIXORA AI / Real Estate AI Pro\
**Local repository:**
`D:\My Projects\real-estate-ai-pro-main\real-estate-ai-pro-main`\
**Remote:** `https://github.com/amijoiya/real-estate-ai-pro.git`
(`origin/main`)\
**Status:** Inspection completed; implementation not yet started.

> This document records findings from the inspected source code and
> terminal outputs. "Not found" means no implementation was identified
> in the inspected project files; it is not a claim that no external
> service/account exists.

------------------------------------------------------------------------

## 1. Executive summary

PIXORA currently has a substantial React/TanStack frontend and a
demo-oriented application store. The UI includes project, image,
editing, bulk, storage, pricing and billing surfaces. However, the
inspected implementation is not yet a production-ready end-to-end SaaS.

The most important gaps are:

1.  Authentication is demo-only; no secure identity provider or route
    guards were found.
2.  App data is held in memory and is seeded on startup; no
    persistence/database mechanism was found.
3.  Image processing in the frontend is a CSS/demo simulation, not
    actual pixel-level AI editing.
4.  The Python image enhancement script is CLI-only; no HTTP API or
    frontend connection was found.
5.  Storage is an in-browser demo driver; no persistent cloud/R2 driver
    was found.
6.  Pricing changes are local demo state; no Stripe integration was
    found.
7.  Quota values are displayed and incremented locally, but server-side
    enforcement was not found.
8.  The `/admin` navigation link exists, but no corresponding route was
    found.

**Do not describe the current build as a fully working AI photo-editing
SaaS.** It is a frontend/demo foundation with some useful service
abstractions and a small Python enhancement script.

------------------------------------------------------------------------

## 2. Repository integrity and safety

### Git state

-   Local branch: `master`.
-   Local `HEAD` is invalid: `git rev-parse --verify HEAD` returned
    `Needed a single revision`.
-   `git status` reported no commits yet and all local project files
    untracked.
-   `git ls-files` reported zero tracked files.
-   `.git/HEAD` points to `refs/heads/master`, but the local master ref
    is missing.
-   `origin/main` exists and points to
    `05faa805bb63706dc370f738c6863465b7e8e470`.
-   `git fsck --full --no-reflogs` reported no corruption errors and 18
    dangling blobs. The blobs were matched to local files, including a
    compiled Python cache file. No dangling commit/tree was identified
    in the inspected output.
-   Original local commit history was not recovered. Do not assume it
    can be reconstructed from the dangling blobs.

### Local vs GitHub file comparison

  Result           Count
  -------------- -------
  GitHub files        99
  Local files        108
  Identical           91
  Different            8
  Local-only           9
  GitHub-only          0

**Eight modified files:**

-   `src/components/app/AppShell.tsx`
-   `src/components/BeforeAfterSlider.tsx`
-   `src/components/PricingPlans.tsx`
-   `src/components/site/SiteFooter.tsx`
-   `src/routes/index.tsx`
-   `src/routeTree.gen.ts`
-   `src/services/types.ts`
-   `src/store/appStore.ts`

**Nine local-only files:**

-   `package-lock.json`
-   `python_backend/image_processor.py`
-   `src/components/DemoRenderImage.tsx`
-   `src/routes/billing.tsx`
-   `src/routes/bulk.tsx`
-   `src/routes/dashboard.tsx`
-   `src/routes/projects.$projectId.tsx`
-   `src/routes/projects.tsx`
-   `src/routes/storage.tsx`

All 99 GitHub files were present locally. Preserve local-only and
modified files; do not blindly restore remote versions.

### Safety backup

A successful backup was created at:

`D:\My Projects\real-estate-ai-pro-main\PIXORA-SAFETY-BACKUP-20261224-023950`

Robocopy reported 152 files copied, 2.20 MB, zero failed and zero
mismatched. The backup includes `.git` metadata and important source
files. Build/cache folders were excluded. **Preserve this backup; do not
overwrite or delete it.**

### Git safety rules

Until a deliberate Git recovery plan is approved:

-   Do not run `git reset --hard`, `git clean`, `git checkout` to
    overwrite files, `git restore`, reinitialization, garbage
    collection, force-push, rebase, amend or squash.
-   Do not delete dangling objects or the safety backup.
-   Do not push commits until the local/remote history situation is
    understood.
-   Keep a separate backup before any future repository repair.

------------------------------------------------------------------------

## 3. Technology and build baseline

-   Frontend: React 19, TanStack Router/Start, Vite, Tailwind CSS 4.
-   Vite configuration uses `@lovable.dev/vite-tanstack-config` and a
    Nitro Cloudflare target.
-   `src/server.ts` is the TanStack Start SSR request handler/error
    wrapper; it is not an application API backend.
-   Package scripts include `dev`, `build`, `build:dev`, `preview`,
    `lint` and `format`.
-   No dedicated test runner or typecheck script was found.
-   TypeScript strict mode is enabled; Python is outside the TypeScript
    project.
-   Baseline production build succeeded.
-   Baseline lint reported 3 Prettier errors in `src/routes/index.tsx`
    (around lines 169, 170 and 182) and 6
    `react-refresh/only-export-components` warnings in shadcn
    components. Do not run automatic formatting/fixes until the relevant
    local changes are reviewed.

A running process on port 8080 was identified as Vite dev server
(`node ... vite dev --host 127.0.0.1`). `GET http://127.0.0.1:8080/`
returned HTTP 200 and the PIXORA page title. This confirms the
development server responds; it does not prove production readiness.

------------------------------------------------------------------------

## 4. Frontend routes and navigation

Inspected route paths:

-   `/`
-   `/pricing`
-   `/auth/login`
-   `/auth/signup`
-   `/auth/forgot-password`
-   `/dashboard`
-   `/projects`
-   `/projects/$projectId`
-   `/bulk`
-   `/storage`
-   `/billing`

The app navigation includes `/admin`, but no `admin.tsx` route or
generated route registration was found. This is a broken/missing
navigation destination unless supplied elsewhere.

The homepage's local version intentionally replaced before/after slider
sections with standalone images and copy explaining that matched
comparisons will return once verified pairs are available. Do not
restore the GitHub version automatically.

------------------------------------------------------------------------

## 5. Authentication and access control

`src/lib/authClient.ts` uses a demo authentication client:

-   Sign-in stores the entered email/name in the local app store; the
    password is not authenticated against a server.
-   Sign-up stores the supplied name/email locally.
-   Google sign-in uses a fixed demo identity.
-   Password reset waits but does not send a real reset email.
-   Sign-out clears the in-memory user.

The app store starts with a seeded user. A source scan found no route
guards using `beforeLoad`, `redirect`, `requireAuth` or
`isAuthenticated`.

**Assessment:** authentication UI exists, but real authentication,
secure sessions, OAuth and protected routes were not found.

------------------------------------------------------------------------

## 6. State, projects and image management

`src/store/appStore.ts` initializes state with `seed()` and uses
`useSyncExternalStore` to notify React of changes. The store contains
project/image/job operations:

-   `createProject`, `renameProject`, `deleteProject`,
    `setProjectStatus`
-   `addImage`, `deleteImage`, `updateImage`, `updateSettings`
-   `enqueue`, `updateJob`, `retryJob`, `clearCompletedJobs`
-   `incrementUsage`, `setPlan`, `signIn`, `signOut`

No localStorage, sessionStorage, IndexedDB or database persistence
mechanism was found in the inspected source scan. State is therefore
in-memory and seeded again after a fresh application load.

Some UI operations are implemented in the store, but this does not mean
they are persisted or synchronized across devices.

------------------------------------------------------------------------

## 7. AI processing and job queue

`src/services/aiProcessingService.ts` identifies the active
implementation as `demoProvider`. The demo provider produces CSS
filter/overlay/replacement metadata rather than actual edited image
pixels.

Examples of simulated tools include auto-enhance, HDR, exposure, lens
correction, sky replacement, twilight, virtual staging, object removal,
TV replacement and privacy blur. Several operations are visual
placeholders or no-op-like effects, not genuine image transformations.

Provider catalogue entries are placeholders; no live external model
provider was connected in the inspected implementation.

### Store workflow findings

-   `enqueue()` creates a job and starts `runJob()`.
-   `runJob()` advances progress using random increments and timers.
-   At 100%, `finishJob()` invokes the AI service.
-   `finishJob()` saves `demoRender` metadata and a randomly generated
    quality score.
-   Usage increments locally after completion.
-   Failures update the job status/message.

Additional issues:

-   `presetId` is saved on the job but is not passed into
    `aiProcessingService.process()`.
-   The bulk page selects `selectedPreset?.tools[0]`; only the first
    tool of a preset is enqueued, while the UI can display the preset
    label.
-   Processing uses the image's current settings, not a demonstrated
    preset-specific settings payload.
-   The job's recorded provider is captured at enqueue time, but the
    service call uses the service's active provider at processing time.
    These could differ if provider selection changes.
-   No server-backed queue, durable job state or server-side retry
    system was found.
-   Quota checks before processing were not found.

**Assessment:** demo job orchestration exists; production image
processing and reliable job execution remain unimplemented.

------------------------------------------------------------------------

## 8. Python backend

Only `python_backend/image_processor.py` was found in the backend
directory, alongside `__pycache__`. No `requirements.txt`,
`pyproject.toml`, `Pipfile` or `environment.yml` was found at the
inspected root.

The script:

-   Uses Pillow and NumPy.
-   Opens an input image, converts it to RGB, applies
    brightness/contrast/color/sharpness enhancement and saves a JPEG.
-   Is exposed through an `argparse` command-line interface.
-   Does not expose an HTTP API in the inspected code.

Python 3.14.0, Pillow 13.0.0 and NumPy 2.5.5 were reported installed
globally on the development machine. This does not establish
reproducible project dependencies.

No frontend call/HTTP bridge to this Python script was found. No actual
RAW decoder was found.

**Assessment:** useful initial enhancement script, not a connected
backend service.

------------------------------------------------------------------------

## 9. Upload, storage and RAW handling

-   The dashboard file picker accepts `.jpg`, `.jpeg`, `.png`, `.tif`,
    `.tiff`, `.dng`, `.cr2`, `.nef` and `.arw`.
-   The accept attribute is only a file-picker hint, not secure
    validation.
-   The inspected scan found no explicit upload size checks, robust
    MIME/content validation or server-side upload validation.
-   `storageService.ts` registers only a demo in-browser driver. Upload
    progress is simulated and removal is a no-op.
-   No persistent S3-compatible/Cloudflare R2 driver or server-side
    object storage integration was found.
-   `rawConnector.ts` returns browser object URLs for standard images.
    RAW files use a demo stub with placeholder preview metadata; actual
    RAW decoding is not implemented.

------------------------------------------------------------------------

## 10. Billing, plans and quota

Pricing UI defines Free, Starter, Pro, Business and Enterprise plans.
The billing/pricing flow changes the plan in local app state; the UI
itself indicates demo/local behavior.

No Stripe integration or real payment flow was found.

Quota counters are displayed and locally incremented, but no server-side
enforcement was found. `incrementUsage()` adds one processed image/API
call and a fixed 6 MB to edited storage per successful demo job. These
are demo estimates, not measured storage accounting.

------------------------------------------------------------------------

## 11. Homepage assets and comparison slider

Image metadata checks:

  Asset                      Dimensions Format
  ----------------------- ------------- --------
  `exterior-before.jpg`     1600 × 1008 JPEG
  `exterior-after.jpg`      1600 × 1008 JPEG
  `interior-empty.jpg`       1408 × 912 JPEG
  `interior-staged.jpg`      1408 × 912 JPEG

The user confirmed the matching pairs:

-   `exterior-before.jpg` ↔ `exterior-after.jpg`
-   `interior-empty.jpg` ↔ `interior-staged.jpg`

Do not mix the two properties.

The local homepage imports the exterior before/after and interior staged
assets, but the inspected showcase displays standalone after/staged
images rather than comparisons. The local homepage's change appears
intentional and should be preserved pending a deliberate visual
decision.

`BeforeAfterSlider.tsx` supports horizontal/vertical orientation,
pointer dragging, clipping and labels. Accessibility is limited:
keyboard slider controls/complete slider semantics were not identified.
The handle arrow appeared garbled in terminal output; verify actual
browser rendering and file encoding before changing it. Test
pointer/touch behavior on desktop and mobile.

------------------------------------------------------------------------

## 12. Known baseline issues and risks

1.  Missing `/admin` route despite navigation link.
2.  No persistent state or database.
3.  Demo authentication and no route protection.
4.  CSS-based demo image processing rather than actual pixel
    transformations.
5.  Python script not exposed as an API and not connected to frontend.
6.  No persistent cloud storage.
7.  RAW preview is a stub.
8.  No real payment integration.
9.  Quotas are not securely enforced.
10. Bulk preset applies only the first tool.
11. No dedicated automated test suite was found.
12. Three Prettier lint errors and six React Refresh warnings at
    baseline.
13. Git local branch/history is in an abnormal state; avoid destructive
    repair.

------------------------------------------------------------------------

## 13. Recommended implementation roadmap

### Phase 0 --- Protect and stabilize

-   Preserve the safety backup.
-   Keep a clean audit baseline and inspect the eight modified files
    before any edits.
-   Resolve the Git recovery strategy separately; do not sacrifice local
    work.
-   Decide the deployment/runtime architecture before adding
    infrastructure.

### Phase 1 --- Real application foundation

-   Select and configure database/authentication architecture.
-   Implement secure sessions and protected routes.
-   Persist users, projects, images, settings, jobs and usage.
-   Add migrations and environment configuration.
-   Implement the missing admin route with role-based access control, or
    remove the navigation link until it exists.

### Phase 2 --- Real image workflow

-   Convert the Python enhancement code into a service/API with
    reproducible dependencies.
-   Implement upload validation and actual image decoding.
-   Connect the frontend to real pixel-processing operations.
-   Provide preview, export and error handling.
-   Start with reliable brightness, contrast, color/white balance,
    sharpness and export before attempting complex AI tools.

### Phase 3 --- Storage and job processing

-   Connect persistent object storage (for example, an appropriately
    configured S3-compatible/R2 service).
-   Store original and edited assets with ownership/access controls.
-   Implement durable background jobs, progress, retry and idempotency.
-   Make bulk presets execute all intended tools in a defined order.
-   Measure actual storage usage and enforce quotas server-side.

### Phase 4 --- Billing and SaaS controls

-   Integrate Stripe only after plans, entitlements and account model
    are defined.
-   Implement webhook verification and subscription state
    synchronization.
-   Enforce image/API/storage quotas on the server.
-   Add audit logs and admin controls.

### Phase 5 --- QA and launch

-   Add unit/integration/e2e tests.
-   Test upload → processing → preview → export end to end.
-   Test authorization, billing webhooks, quota boundaries and failure
    recovery.
-   Perform responsive/accessibility/performance checks.
-   Configure production secrets, monitoring, backups and deployment.

------------------------------------------------------------------------

## 14. Working rules for future changes

-   Do not overwrite local changes with GitHub files without reviewing
    the diff.
-   Do not run destructive Git commands while repository history is
    unresolved.
-   Do not claim a feature is production-ready until it is tested
    against its real backend/service.
-   Keep demo functionality visibly labelled as demo until replaced.
-   Make small, reviewable changes and validate each phase.
-   Use the VS Code Agentic window selectively; first define a narrow
    task and acceptance criteria to conserve usage.
-   Keep this document updated as implementation progresses, recording
    what was actually tested rather than what is merely planned.

------------------------------------------------------------------------

## 15. Current decision

**Audit status: complete for the inspected scope.**\
**Code changes made during this audit: none.**\
**Next recommended action:** agree on the target production architecture
and prioritize Phase 1, while preserving the current project and safety
backup.
