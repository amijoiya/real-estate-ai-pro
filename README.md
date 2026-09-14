# Real Estate AI Pro

Build PIXORA AI ("Professional AI Real Estate Photo Editing"), a modern, premium AI-assisted real estate photo editing SaaS platform.

Include:
1. Landing Page: Hero with 'Start Editing' and 'View Demo' CTAs, interactive before/after image comparison showcase, feature breakdowns (AI Enhancements, Sky Replacement, Day to Dusk/Twilight, Virtual Staging, Bulk Processing), pricing tiers (Free, Starter, Pro, Business, Enterprise), FAQ, and footer.
2. Authentication UI: Login, Sign Up, Forgot Password, and Google login placeholder with clean Supabase-ready auth structure.
3. User Dashboard: Overview cards (Images Processed, Storage Used, Active Projects, Processing Jobs, Completed/Failed), recent projects list, quick actions.
4. Project Management: Create/rename/delete projects, status badges (Draft, Uploading, Processing, Completed, Failed), grid & table views, batch downloads.
5. Image Uploader: Drag-and-drop uploader supporting JPEG/PNG/TIFF and RAW formats (DNG, CR2, NEF, ARW) with upload progress, thumbnails, file metadata, and modular architecture for real RAW processing connectors.
6. Interactive AI Editor:
   - Canvas: High-res property photo preview with zoom, pan, fullscreen, split horizontal/vertical Before/After comparison slider.
   - Left Sidebar: Tools (Auto Enhance, HDR, Exposure, Lens/Perspective Correction, Sky Replacement, Object/Reflection Removal, Twilight/Day to Dusk, Virtual Staging, TV/LCD Replacement, License Plate & Privacy Blur).
   - Tool-specific controls: Sky library selector (Clear Blue, Sunset, Golden Hour, Twilight, Dawn), Virtual Staging (Room selector: Living Room, Bedroom, Kitchen, etc.; Styles: Modern, Scandinavian, Luxury, Minimalist), Twilight/Day-to-Dusk sliders.
   - Right Panel: Presets, intensity slider, apply, regenerate, and reset controls.
7. Bulk Processing & Queue: Multi-image selector, batch preset applicator, real-time simulated processing queue with progress bars, status breakdown, and quality check review.
8. Storage & Usage Tracking: Storage breakdown (Originals, Edited, RAWs), Cloudflare R2-ready storage architecture, monthly quota progress bars, API usage statistics.
9. Pricing & Subscription UI: Interactive pricing plans (Free, Starter, Pro, Business, Enterprise) ready for Stripe integration.
10. Admin Dashboard: Overview metrics, user management, job queue monitoring, AI provider settings (modular abstraction for swapping AI models/APIs: Provider A, Provider B, Custom Models), system logs.
11. Architecture: Clean modular AI processing service layer (`aiProcessingService`) with clearly labeled demo processing mode, toast notifications, responsive desktop/tablet/mobile design, and realistic architectural photography assets.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/b7a4ab23-d70d-4ebf-94c9-4794277a2619).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
