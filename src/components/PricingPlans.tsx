import { Check } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PLANS, type Plan } from "@/data/plans";
import { cn } from "@/lib/utils";

export function PricingPlans({
  currentPlan,
  onSelect,
  ctaLabel = "Choose plan",
}: {
  currentPlan?: Plan["name"];
  onSelect?: (plan: Plan) => void;
  ctaLabel?: string;
}) {
  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-5">
      {PLANS.map((plan) => {
        const current = currentPlan === plan.name;
        return (
          <Card
            key={plan.id}
            className={cn(
              "relative flex flex-col",
              plan.highlight && "border-primary/60 shadow-[0_0_0_1px_var(--color-primary)]",
            )}
          >
            {plan.highlight ? (
              <Badge className="absolute -top-3 left-5">Most popular</Badge>
            ) : null}
            <CardHeader>
              <CardTitle className="font-display text-lg">{plan.name}</CardTitle>
              <CardDescription>{plan.blurb}</CardDescription>
              <div className="pt-3">
                {plan.price === null ? (
                  <span className="font-display text-3xl font-bold">Custom</span>
                ) : (
                  <>
                    <span className="font-display text-4xl font-bold">${plan.price}</span>
                    <span className="ml-1 text-sm text-muted-foreground">/{plan.cadence}</span>
                  </>
                )}
              </div>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col">
              <div className="mb-4 space-y-1 text-sm">
                <p className="font-medium">{plan.images}</p>
                <p className="text-muted-foreground">{plan.storage}</p>
              </div>
              <ul className="mb-6 flex-1 space-y-2.5">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    {f}
                  </li>
                ))}
              </ul>
              <Button
                className="w-full"
                variant={plan.highlight ? "default" : "secondary"}
                disabled={current}
                onClick={() => onSelect?.(plan)}
              >
                {current ? "Current plan" : plan.price === null ? "Contact sales" : ctaLabel}
              </Button>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
