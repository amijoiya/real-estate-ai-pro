import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import exteriorAfter from "@/assets/exterior-after.jpg";
import { Logo } from "@/components/site/SiteHeader";
import { Button } from "@/components/ui/button";

export function GoogleButton({ onClick }: { onClick: () => void }) {
  return (
    <Button type="button" variant="outline" className="w-full" onClick={onClick}>
      <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M21.35 11.1H12v2.98h5.35c-.23 1.4-1.63 4.1-5.35 4.1-3.22 0-5.85-2.66-5.85-5.94S8.78 6.3 12 6.3c1.83 0 3.06.78 3.76 1.45l2.56-2.47C16.7 3.78 14.55 2.9 12 2.9 6.98 2.9 2.9 6.98 2.9 12S6.98 21.1 12 21.1c5.24 0 8.7-3.68 8.7-8.86 0-.6-.06-1.05-.15-1.14Z"
        />
      </svg>
      Continue with Google
    </Button>
  );
}

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-sm">
          <Logo />
          <h1 className="mt-10 font-display text-3xl font-bold tracking-tight">{title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <div className="mt-6 text-sm text-muted-foreground">{footer}</div>
          <p className="mt-10 text-xs text-muted-foreground">
            <Link to="/" className="hover:text-foreground">
              ← Back to home
            </Link>
          </p>
        </div>
      </div>
      <div className="relative hidden lg:block">
        <img
          src={exteriorAfter}
          alt="Twilight exterior of a modern home edited with PIXORA AI"
          className="h-full w-full object-cover"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
        <blockquote className="absolute bottom-12 left-12 right-12 font-display text-2xl font-semibold leading-snug">
          “A full twilight set delivered before we left the driveway.”
          <span className="mt-3 block text-sm font-normal text-muted-foreground">
            Real estate photographer, Westlake
          </span>
        </blockquote>
      </div>
    </div>
  );
}
