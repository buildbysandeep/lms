"use client";

import Link from "next/link";
import { AlertTriangle, Home, RefreshCw, SearchX } from "lucide-react";

/** Full-screen error state with a retry button (for error.tsx boundaries). */
export function ErrorScreen({
  title = "Something went wrong",
  message = "An unexpected error occurred. Please try again.",
  onRetry,
  homeHref = "/dashboard",
  homeLabel = "Dashboard",
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
  homeHref?: string;
  homeLabel?: string;
}) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center p-6 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-error/10">
        <AlertTriangle className="h-8 w-8 text-error" />
      </div>
      <h1 className="mt-5 font-headline text-2xl font-extrabold text-on-surface">{title}</h1>
      <p className="mt-2 max-w-md text-sm text-on-surface-variant">{message}</p>
      <div className="mt-6 flex gap-3">
        {onRetry && (
          <button
            onClick={onRetry}
            className="soul-gradient inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold text-white"
          >
            <RefreshCw className="h-4 w-4" /> Try again
          </button>
        )}
        <Link
          href={homeHref}
          className="inline-flex items-center gap-2 rounded-full border border-outline-variant/50 px-5 py-2.5 text-sm font-bold text-on-surface hover:bg-surface-container"
        >
          <Home className="h-4 w-4" /> {homeLabel}
        </Link>
      </div>
    </div>
  );
}

/** Branded 404 screen. */
export function NotFoundScreen({
  title = "Page not found",
  message = "The page you're looking for doesn't exist or has moved.",
  homeHref = "/dashboard",
  homeLabel = "Back to dashboard",
}: {
  title?: string;
  message?: string;
  homeHref?: string;
  homeLabel?: string;
}) {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center p-6 text-center">
      <p className="font-headline text-7xl font-extrabold text-primary/30">404</p>
      <div className="mt-2 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
        <SearchX className="h-7 w-7 text-primary" />
      </div>
      <h1 className="mt-4 font-headline text-2xl font-extrabold text-on-surface">{title}</h1>
      <p className="mt-2 max-w-md text-sm text-on-surface-variant">{message}</p>
      <Link
        href={homeHref}
        className="soul-gradient mt-6 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-white"
      >
        <Home className="h-4 w-4" /> {homeLabel}
      </Link>
    </div>
  );
}
