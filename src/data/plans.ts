export interface Plan {
  id: string;
  name: "Free" | "Starter" | "Pro" | "Business" | "Enterprise";
  price: number | null;
  cadence: string;
  blurb: string;
  images: string;
  storage: string;
  features: string[];
  highlight?: boolean;
}

export const PLANS: Plan[] = [
  {
    id: "free",
    name: "Free",
    price: 0,
    cadence: "forever",
    blurb: "Try every tool on a handful of listings.",
    images: "10 images / month",
    storage: "1 GB storage",
    features: ["Auto enhance", "Sky replacement", "Watermarked exports", "Community support"],
  },
  {
    id: "starter",
    name: "Starter",
    price: 29,
    cadence: "per month",
    blurb: "For solo agents shooting their own listings.",
    images: "150 images / month",
    storage: "25 GB storage",
    features: ["All enhancement tools", "Day to dusk", "Full-resolution exports", "Email support"],
  },
  {
    id: "pro",
    name: "Pro",
    price: 79,
    cadence: "per month",
    blurb: "For photographers with a steady listing pipeline.",
    images: "2,000 images / month",
    storage: "100 GB storage",
    features: [
      "Everything in Starter",
      "Virtual staging",
      "Bulk processing & presets",
      "RAW ingest (DNG, CR2, NEF, ARW)",
      "Priority queue",
    ],
    highlight: true,
  },
  {
    id: "business",
    name: "Business",
    price: 199,
    cadence: "per month",
    blurb: "For studios and brokerages with a team.",
    images: "10,000 images / month",
    storage: "1 TB storage",
    features: [
      "Everything in Pro",
      "Team seats & roles",
      "Quality-check review queue",
      "API access",
      "Shared brand presets",
    ],
  },
  {
    id: "enterprise",
    name: "Enterprise",
    price: null,
    cadence: "custom",
    blurb: "Volume pipelines, custom models, dedicated support.",
    images: "Unlimited images",
    storage: "Custom storage",
    features: [
      "Everything in Business",
      "Custom AI model routing",
      "Dedicated infrastructure",
      "SSO & audit logs",
      "Named success manager",
    ],
  },
];
