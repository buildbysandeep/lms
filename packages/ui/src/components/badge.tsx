"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
  {
    variants: {
      variant: {
        default: "bg-surface-container-high text-on-surface",
        primary: "bg-primary-fixed text-on-primary-fixed-variant",
        success: "bg-secondary-container text-on-secondary-container",
        warning: "bg-tertiary-fixed text-on-tertiary-fixed-variant",
        error: "bg-error-container text-on-error-container",
        outline: "border border-outline-variant text-on-surface-variant",
        muted: "bg-surface-container text-on-surface-variant",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
