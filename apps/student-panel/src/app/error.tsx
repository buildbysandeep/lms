"use client";

import { useEffect } from "react";
import { ErrorScreen } from "@/components/ui/state-screens";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Surface to the console / error monitoring (Sentry — see Task 17).
    console.error(error);
  }, [error]);

  return <ErrorScreen onRetry={reset} homeHref="/home" homeLabel="Go home" />;
}
