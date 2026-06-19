import type { AdminNotificationKind } from "@prisma/client";
import { prisma } from "./prisma.js";

export type NotifyAdminInput = {
  kind: AdminNotificationKind;
  title: string;
  body?: string;
  href?: string;
  metadata?: Record<string, unknown>;
};

export async function notifyAdmin(input: NotifyAdminInput) {
  await prisma.adminNotification.create({
    data: {
      kind: input.kind,
      title: input.title,
      body: input.body ?? null,
      href: input.href ?? null,
      metadata: (input.metadata ?? null) as never,
    },
  });
}

/** Fire-and-forget — never blocks or throws into the caller. */
export function safeNotifyAdmin(input: NotifyAdminInput) {
  void notifyAdmin(input).catch(() => {
    /* notification persistence is best-effort */
  });
}
