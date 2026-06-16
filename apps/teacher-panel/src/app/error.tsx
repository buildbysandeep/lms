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
    console.error(error);
  }, [error]);

  return <ErrorScreen onRetry={reset} />;
}
