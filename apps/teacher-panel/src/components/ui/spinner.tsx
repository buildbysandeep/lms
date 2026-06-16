import { Loader2 } from "lucide-react";

/** Inline spinner for button-level async feedback. */
export function Spinner({ className = "h-4 w-4" }: { className?: string }) {
  return <Loader2 className={`animate-spin ${className}`} aria-hidden />;
}
