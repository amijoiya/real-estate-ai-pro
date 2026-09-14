import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";

import { PricingPlans } from "@/components/PricingPlans";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { store, useAppState } from "@/store/appStore";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing — PIXORA AI" },
      {
        name: "description",
        content:
          "PIXORA AI pricing: Free, Starter, Pro, Business and Enterprise plans for AI real estate photo editing.",
      },
      { property: "og:title", content: "Pricing — PIXORA AI" },
      {
        property: "og:description",
        content: "Volume-based plans for agents, photographers and studios.",
      },
    ],
  }),
  component: Pricing,
});

const BILLING_FAQ = [
  {
    q: "How is an image counted?",
    a: "Each processed export counts once, no matter how many tools you stacked on it. Re-running the same image after a tweak does not count again within the same day.",
  },
  {
    q: "What happens if I go over my monthly quota?",
    a: "Processing pauses rather than silently charging you. You can top up or upgrade from the subscription page.",
  },
  {
    q: "Do you store my originals?",
    a: "Originals, edited exports and RAW files are stored separately with independent retention, and you can purge any bucket from the storage page.",
  },
];

function Pricing() {
  const { usage } = useAppState();
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6">
        <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
          Pricing that scales with your shoot volume
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
          Every plan includes the full tool set. You are only ever paying for volume, storage and
          team features.
        </p>
        <div className="mt-12">
          <PricingPlans
            currentPlan={usage.plan}
            onSelect={(plan) => {
              if (plan.price === null) {
                toast.info("Our team will reach out about Enterprise pricing.");
                return;
              }
              store.setPlan(plan.name);
              toast.success(`Switched to the ${plan.name} plan.`);
            }}
          />
        </div>
        <div className="mx-auto mt-20 max-w-3xl">
          <h2 className="font-display text-2xl font-bold">Billing questions</h2>
          <Accordion type="single" collapsible className="mt-6">
            {BILLING_FAQ.map((f) => (
              <AccordionItem key={f.q} value={f.q}>
                <AccordionTrigger className="text-left font-medium">{f.q}</AccordionTrigger>
                <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
