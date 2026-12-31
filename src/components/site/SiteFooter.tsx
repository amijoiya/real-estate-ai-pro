import { Link } from "@tanstack/react-router";

import { Logo } from "@/components/site/SiteHeader";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { label: "Pricing", to: "/pricing" as const },
      { label: "Dashboard", to: "/dashboard" as const },
      { label: "Bulk processing", to: "/bulk" as const },
      { label: "Storage & usage", to: "/storage" as const },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Log in", to: "/auth/login" as const },
      { label: "Sign up", to: "/auth/signup" as const },
      { label: "Forgot password", to: "/auth/forgot-password" as const },
      { label: "Admin", to: "/admin" as const },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-card/40">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo />
          <p className="mt-4 max-w-sm text-sm text-muted-foreground">
            Professional AI real estate photo editing. Enhance, stage and re-sky entire shoots in
            minutes instead of days.
          </p>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h3 className="font-display text-sm font-semibold">{col.title}</h3>
            <ul className="mt-4 space-y-2.5">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link
                    to={l.to as string}
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-border px-4 py-6 text-center text-xs text-muted-foreground sm:px-6">
        © {new Date().getFullYear()} PIXORA AI. Auto Enhance and Object Removal run locally; other
        editing tools use demo previews.
      </div>
    </footer>
  );
}
