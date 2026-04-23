import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  icon?: LucideIcon;
  title: string;
  description?: string;
  className?: string;
  action?: React.ReactNode;
};

export function EmptyState({ icon: Icon, title, description, className, action }: Props) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-outline-variant/60 bg-surface-container-low p-10 text-center",
        className,
      )}
    >
      {Icon ? (
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-fixed/40 text-primary">
          <Icon className="h-5 w-5" />
        </div>
      ) : null}
      <p className="font-headline text-base font-bold text-on-surface">{title}</p>
      {description ? (
        <p className="max-w-md text-sm text-on-surface-variant">{description}</p>
      ) : null}
      {action}
    </div>
  );
}
