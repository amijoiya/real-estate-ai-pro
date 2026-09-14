import { Link, createFileRoute } from "@tanstack/react-router";
import {
  ArrowRight,
  Building2,
  Images,
  Layers,
  Play,
  Sparkles,
  Sofa,
  SunMoon,
  Wand2,
} from "lucide-react";

import exteriorAfter from "@/assets/exterior-after.jpg";
import exteriorBefore from "@/assets/exterior-before.jpg";
import interiorEmpty from "@/assets/interior-empty.jpg";
import interiorStaged from "@/assets/interior-staged.jpg";
import { BeforeAfterSlider } from "@/components/BeforeAfterSlider";
import { PricingPlans } from "@/components/PricingPlans";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "PIXORA AI — Professional AI Real Estate Photo Editing" },
      {
        name: "description",
        content:
          "AI photo editing for real estate: auto enhance, sky replacement, day to dusk, virtual staging and bulk processing for entire shoots.",
      },
      { property: "og:title", content: "PIXORA AI — AI Real Estate Photo Editing" },
      {
        property: "og:description",
        content: "Studio-quality listing photos in minutes. Enhance, re-sky, stage and deliver.",
      },
    ],
  }),
  component: Landing,
});

const FEATURES = [
  {
    icon: Wand2,
    title: "AI Enhancements",
    body: "One-pass exposure, white balance, clarity and perspective correction tuned for interiors and exteriors.",
  },
  {
    icon: Sparkles,
    title: "Sky Replacement",
    body: "Swap flat grey skies for a curated library — clear blue, sunset, golden hour, twilight or dawn.",
  },
  {
    icon: SunMoon,
    title: "Day to Dusk",
    body: "Turn a midday shot into a twilight hero image with realistic window glow and ambient light.",
  },
  {
    icon: Sofa,
    title: "Virtual Staging",
    body: "Furnish empty rooms by room type and style — modern, Scandinavian, luxury or minimalist.",
  },
  {
    icon: Layers,
    title: "Bulk Processing",
    body: "Apply a preset across an entire shoot and watch the queue clear with live progress and QC review.",
  },
  {
    icon: Images,
    title: "RAW Ingest",
    body: "Drop DNG, CR2, NEF and ARW files straight from the card alongside JPEG, PNG and TIFF.",
  },
];

const FAQ = [
  {
    q: "What image formats can I upload?",
    a: "JPEG, PNG and TIFF, plus RAW files from most cameras — DNG, CR2, NEF and ARW. RAW files keep their original data and are decoded through a dedicated processing connector.",
  },
  {
    q: "How long does an edit take?",
    a: "A single enhancement typically finishes in seconds. A full shoot processed in bulk runs through the queue in parallel, and you can keep working while it does.",
  },
  {
    q: "Are my edits realistic enough for MLS listings?",
    a: "Yes. Enhancements are tuned to stay within listing guidelines, and virtually staged images are flagged so you can disclose them.",
  },
  {
    q: "Can I cancel or change plan any time?",
    a: "Yes. Plans are month to month, and you keep access to everything you have already exported.",
  },
  {
    q: "Is this a live AI model right now?",
    a: "This build runs in a clearly labelled demo processing mode — results are simulated in the browser. The service layer is built so a real model provider can be connected without changing the interface.",
  },
];

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />

      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: "var(--gradient-glow)" }}
        />
        <div className="relative mx-auto grid w-full max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:items-center lg:py-24">
          <div>
            <Badge variant="secondary" className="gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Demo processing mode
            </Badge>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
              Professional AI real estate{" "}
              <span className="text-primary">photo editing</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted-foreground">
              Enhance, re-sky, stage and dusk-convert an entire shoot before the seller gets home.
              Built for agents, photographers and studios who ship listings daily.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button size="lg" asChild>
                <Link to="/dashboard">
                  Start Editing <ArrowRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <a href="#showcase">
                  <Play className="mr-1 h-4 w-4" /> View Demo
                </a>
              </Button>
            </div>
            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-6">
              {[
                ["30s", "Average edit"],
                ["12+", "AI tools"],
                ["RAW", "DNG · CR2 · NEF"],
              ].map(([k, v]) => (
                <div key={v}>
                  <dt className="font-display text-2xl font-bold text-primary">{k}</dt>
                  <dd className="text-xs uppercase tracking-wide text-muted-foreground">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="relative">
            <BeforeAfterSlider
              beforeSrc={exteriorBefore}
              afterSrc={exteriorAfter}
              className="aspect-[16/10] shadow-[var(--shadow-elevated)]"
              beforeLabel="Straight out of camera"
              afterLabel="PIXORA AI"
            />
          </div>
        </div>
      </section>

      <section id="showcase" className="border-y border-border bg-card/30 py-16 sm:py-20">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Drag to see the difference
          </h2>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            Every transformation below was produced with a single preset. Grab the handle and
            compare.
          </p>
          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            <div>
              <BeforeAfterSlider
                beforeSrc={exteriorBefore}
                afterSrc={exteriorAfter}
                className="aspect-[16/10]"
                beforeLabel="Grey sky"
                afterLabel="Twilight"
              />
              <p className="mt-3 text-sm text-muted-foreground">
                Day to dusk + sky replacement + window glow
              </p>
            </div>
            <div>
              <BeforeAfterSlider
                beforeSrc={interiorEmpty}
                afterSrc={interiorStaged}
                orientation="vertical"
                className="aspect-[16/10]"
                beforeLabel="Empty"
                afterLabel="Staged"
              />
              <p className="mt-3 text-sm text-muted-foreground">
                Virtual staging — living room, Scandinavian
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-24">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Everything a listing needs
          </h2>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            A full post-production pipeline, from card to MLS-ready gallery.
          </p>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <Card key={f.title} className="h-full">
                <CardContent className="pt-6">
                  <span className="grid h-10 w-10 place-items-center rounded-lg bg-primary/15 text-primary">
                    <f.icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-display text-lg font-semibold">{f.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{f.body}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-border bg-card/30 py-16 sm:py-24">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
                Simple, volume-based pricing
              </h2>
              <p className="mt-3 max-w-2xl text-muted-foreground">
                Start free. Upgrade when your shoot volume does.
              </p>
            </div>
            <Button variant="outline" asChild>
              <Link to="/pricing">Compare plans</Link>
            </Button>
          </div>
          <div className="mt-10">
            <PricingPlans ctaLabel="Get started" />
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-24">
        <div className="mx-auto w-full max-w-3xl px-4 sm:px-6">
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Frequently asked questions
          </h2>
          <Accordion type="single" collapsible className="mt-8">
            {FAQ.map((item) => (
              <AccordionItem key={item.q} value={item.q}>
                <AccordionTrigger className="text-left font-medium">{item.q}</AccordionTrigger>
                <AccordionContent className="text-muted-foreground">{item.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      <section className="border-t border-border bg-card/40 py-16">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-6 px-4 sm:px-6">
          <div className="flex items-center gap-4">
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-primary/15 text-primary">
              <Building2 className="h-6 w-6" />
            </span>
            <div>
              <h2 className="font-display text-2xl font-bold">Ready to edit your next listing?</h2>
              <p className="text-sm text-muted-foreground">
                No card needed to try the editor in demo mode.
              </p>
            </div>
          </div>
          <Button size="lg" asChild>
            <Link to="/dashboard">
              Start Editing <ArrowRight className="ml-1 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
