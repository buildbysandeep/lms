import { prisma } from "../../../lib/prisma.js";
import type { Prisma } from "@prisma/client";

export type PurchaseFilters = {
  q?: string;
  status?: "COMPLETED" | "REFUNDED" | "FAILED" | "PENDING";
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
};

export async function list(studentId: string, filters: PurchaseFilters) {
  const pageSize = Math.min(Math.max(filters.pageSize ?? 10, 1), 50);
  const page = Math.max(filters.page ?? 1, 1);

  const where: Prisma.PurchaseWhereInput = { studentId };
  if (filters.status) where.status = filters.status;
  if (filters.q) {
    where.OR = [
      { productName: { contains: filters.q, mode: "insensitive" } },
      { transactionId: { contains: filters.q, mode: "insensitive" } },
      { invoiceNumber: { contains: filters.q, mode: "insensitive" } },
    ];
  }
  if (filters.from || filters.to) {
    where.createdAt = {};
    if (filters.from) where.createdAt.gte = new Date(filters.from);
    if (filters.to) where.createdAt.lte = new Date(filters.to);
  }

  const [items, total, aggregate] = await Promise.all([
    prisma.purchase.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { course: { select: { title: true, slug: true, thumbnailUrl: true } } },
    }),
    prisma.purchase.count({ where }),
    prisma.purchase.aggregate({
      where: { studentId, status: "COMPLETED" },
      _sum: { amountCents: true },
      _count: { _all: true },
    }),
  ]);

  return {
    items: items.map((p) => ({
      id: p.id,
      productName: p.productName,
      invoiceNumber: p.invoiceNumber,
      transactionId: p.transactionId,
      amountCents: p.amountCents,
      currency: p.currency,
      status: p.status,
      paymentBrand: p.paymentBrand,
      paymentLast4: p.paymentLast4,
      receiptUrl: p.receiptUrl,
      createdAt: p.createdAt,
      refundedAt: p.refundedAt,
      course: p.course,
    })),
    page,
    pageSize,
    total,
    totalPages: Math.max(Math.ceil(total / pageSize), 1),
    stats: {
      totalSpentCents: aggregate._sum.amountCents ?? 0,
      totalTransactions: aggregate._count._all,
    },
  };
}
