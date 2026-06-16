import Link from "next/link";
import { AlertTriangle, Home, RefreshCw, SearchX } from "lucide-react";
import { Button } from "@lms/ui";

export function ErrorScreen({
  title = "Something went wrong",
  message = "An unexpected error occurred. Please try again.",
  onRetry,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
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
          <Button onClick={onRetry}>
            <RefreshCw className="mr-2 h-4 w-4" /> Try again
          </Button>
        )}
        <Button variant="outline" asChild>
          <Link href="/dashboard">
            <Home className="mr-2 h-4 w-4" /> Dashboard
          </Link>
        </Button>
      </div>
    </div>
  );
}

export function NotFoundScreen() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center p-6 text-center">
      <p className="font-headline text-7xl font-extrabold text-primary/30">404</p>
      <div className="mt-2 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
        <SearchX className="h-7 w-7 text-primary" />
      </div>
      <h1 className="mt-4 font-headline text-2xl font-extrabold text-on-surface">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-on-surface-variant">
        The page you&apos;re looking for doesn&apos;t exist or has moved.
      </p>
      <Button asChild className="mt-6">
        <Link href="/dashboard">
          <Home className="mr-2 h-4 w-4" /> Back to dashboard
        </Link>
      </Button>
    </div>
  );
}
