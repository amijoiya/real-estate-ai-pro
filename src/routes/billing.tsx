import { Link, createFileRoute } from "@tanstack/react-router";
import { CreditCard, ShieldCheck } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { PricingPlans } from "@/components/PricingPlans";
import { AppShell } from "@/components/app/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { formatBytes, formatNumber } from "@/lib/format";
import { PLANS, type Plan } from "@/data/plans";
import { store, useAppState } from "@/store/appStore";

export const Route = createFileRoute("/billing")({
  head: () => ({
    meta: [
      { title: "Subscription — PIXORA AI" },
      {
        name: "description",
        content: "Manage your PIXORA AI demo subscription and usage limits.",
      },
    ],
  }),
  component: BillingPage,
});

function BillingPage() {
  const { usage } = useAppState();
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const currentPlan = PLANS.find((plan) => plan.name === usage.plan) ?? PLANS[0]!;
  const storageUsed = usage.storageOriginals + usage.storageEdited + usage.storageRaw;
  const imagesRemaining = Math.max(usage.imageQuota - usage.imagesProcessed, 0);
  const apiRemaining = Math.max(usage.apiQuota - usage.apiCalls, 0);

  function selectPlan(plan: Plan) {
    setSelectedPlan(plan);
  }

  function closeDialog() {
    setSelectedPlan(null);
  }

  function confirmPlanChange() {
    if (!selectedPlan || selectedPlan.price === null) return;
    store.setPlan(selectedPlan.name);
    toast.success(`Demo plan changed to ${selectedPlan.name}.`);
    closeDialog();
  }

  const enterpriseSelected = selectedPlan?.price === null;

  return (
    <AppShell
      title="Subscription"
      description="Manage your local demo plan and review the usage it represents."
      actions={
        <Button variant="outline" asChild>
          <Link to="/pricing">Compare Pricing</Link>
        </Button>
      }
    >
      <div className="space-y-6">
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <p className="font-semibold">Demo Billing</p>
              <p className="text-sm text-muted-foreground">
                No real payment is processed. Plan changes are local only and reset when the
                application is refreshed.
              </p>
            </div>
          </CardContent>
        </Card>

        <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <CardDescription>Current plan</CardDescription>
                  <CardTitle className="mt-1 font-display text-3xl">{currentPlan.name}</CardTitle>
                </div>
                <Badge className="gap-2">
                  <CreditCard className="h-3.5 w-3.5" /> Demo plan
                </Badge>
              </div>
              <CardDescription>{currentPlan.blurb}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex items-baseline gap-2">
                <span className="font-display text-4xl font-bold">
                  {currentPlan.price === null ? "Custom" : `$${currentPlan.price}`}
                </span>
                {currentPlan.price !== null ? (
                  <span className="text-sm text-muted-foreground">/{currentPlan.cadence}</span>
                ) : null}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <InfoItem label="Image allowance" value={currentPlan.images} />
                <InfoItem label="Storage allowance" value={currentPlan.storage} />
              </div>
              <div>
                <p className="text-sm font-medium">Included features</p>
                <ul className="mt-2 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
                  {currentPlan.features.slice(0, 6).map((feature) => (
                    <li key={feature}>• {feature}</li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Current usage</CardTitle>
              <CardDescription>Shared with Dashboard and Storage & Usage.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <UsageItem
                label="Images"
                used={usage.imagesProcessed}
                quota={usage.imageQuota}
                format="number"
              />
              <UsageItem
                label="Storage"
                used={storageUsed}
                quota={usage.storageQuota}
                format="bytes"
              />
              <UsageItem
                label="API calls"
                used={usage.apiCalls}
                quota={usage.apiQuota}
                format="number"
              />
              <div className="grid gap-2 border-t border-border pt-4 text-sm sm:grid-cols-2">
                <InfoItem label="Images remaining" value={formatNumber(imagesRemaining)} />
                <InfoItem label="API calls remaining" value={formatNumber(apiRemaining)} />
              </div>
            </CardContent>
          </Card>
        </section>

        <Card>
          <CardHeader>
            <CardTitle>Change demo plan</CardTitle>
            <CardDescription>
              Selecting a plan opens a confirmation step. No payment or transaction is created.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <PricingPlans
              currentPlan={usage.plan}
              onSelect={selectPlan}
              ctaLabel="Change demo plan"
            />
          </CardContent>
        </Card>

        <div className="flex flex-wrap gap-2 text-sm">
          <Button variant="outline" asChild>
            <Link to="/pricing">View public pricing</Link>
          </Button>
          <Button variant="ghost" asChild>
            <Link to="/dashboard">Dashboard</Link>
          </Button>
          <Button variant="ghost" asChild>
            <Link to="/storage">Storage & Usage</Link>
          </Button>
        </div>
      </div>

      <Dialog open={Boolean(selectedPlan)} onOpenChange={(open) => !open && closeDialog()}>
        <DialogContent className="max-w-[calc(100vw-2rem)]">
          <DialogHeader>
            <DialogTitle>
              {enterpriseSelected ? "Contact sales for Enterprise" : "Confirm demo plan change"}
            </DialogTitle>
            <DialogDescription>
              {enterpriseSelected
                ? "Enterprise pricing is custom and handled by the PIXORA AI team in this demo. No transaction has been created."
                : "This is a demo plan change. No payment will be processed."}
            </DialogDescription>
          </DialogHeader>
          {selectedPlan ? (
            <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-4 text-sm">
              <ComparisonRow label="Current plan" value={currentPlan.name} />
              <ComparisonRow label="Selected plan" value={selectedPlan.name} />
              <ComparisonRow
                label="Price"
                value={selectedPlan.price === null ? "Custom" : `$${selectedPlan.price}`}
              />
              <ComparisonRow label="Billing cadence" value={selectedPlan.cadence} />
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={closeDialog}>
              {enterpriseSelected ? "Close" : "Cancel"}
            </Button>
            {enterpriseSelected ? (
              <Button asChild>
                <Link to="/pricing" onClick={closeDialog}>
                  View pricing
                </Link>
              </Button>
            ) : (
              <Button onClick={confirmPlanChange}>Confirm Plan Change</Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-sm font-medium">{value}</p>
    </div>
  );
}

function ComparisonRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}

function UsageItem({
  label,
  used,
  quota,
  format,
}: {
  label: string;
  used: number;
  quota: number;
  format: "bytes" | "number";
}) {
  const percentage = quota ? Math.min((used / quota) * 100, 100) : 0;
  const formatValue = (value: number) =>
    format === "bytes" ? formatBytes(value) : formatNumber(value);
  return (
    <div className="space-y-2">
      <div className="flex justify-between gap-3 text-sm">
        <span>{label}</span>
        <span className="text-muted-foreground">
          {formatValue(used)} of {formatValue(quota)}
        </span>
      </div>
      <Progress value={percentage} />
    </div>
  );
}
