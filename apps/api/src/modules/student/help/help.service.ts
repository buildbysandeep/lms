import { prisma } from "../../../lib/prisma.js";
import { notFound } from "../../../lib/errors.js";
import { safeNotifyAdmin } from "../../../lib/admin-notifications.js";

export async function getHelpHome(q?: string) {
  const where = q
    ? {
        OR: [
          { title: { contains: q, mode: "insensitive" as const } },
          { body: { contains: q, mode: "insensitive" as const } },
          { summary: { contains: q, mode: "insensitive" as const } },
        ],
      }
    : undefined;

  const [articles, popular] = await Promise.all([
    prisma.helpArticle.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      take: 30,
    }),
    prisma.helpArticle.findMany({
      where: { isPopular: true },
      orderBy: { views: "desc" },
      take: 6,
    }),
  ]);

  // Group by category
  const categories = new Map<string, number>();
  articles.forEach((a) => {
    categories.set(a.category, (categories.get(a.category) ?? 0) + 1);
  });

  return {
    categories: Array.from(categories.entries()).map(([name, count]) => ({ name, count })),
    popular: popular.map((a) => ({
      id: a.id,
      slug: a.slug,
      title: a.title,
      category: a.category,
      summary: a.summary,
      views: a.views,
    })),
    articles: articles.map((a) => ({
      id: a.id,
      slug: a.slug,
      title: a.title,
      category: a.category,
      summary: a.summary,
      updatedAt: a.updatedAt,
    })),
  };
}

export async function getArticle(slug: string) {
  const article = await prisma.helpArticle.findUnique({ where: { slug } });
  if (!article) throw notFound("Article not found");
  await prisma.helpArticle.update({ where: { id: article.id }, data: { views: { increment: 1 } } });
  return article;
}

export async function submitTicket(
  studentId: string,
  input: { subject: string; body: string; category?: string },
) {
  const ticket = await prisma.supportTicket.create({
    data: {
      studentId,
      subject: input.subject,
      body: input.body,
      category: input.category ?? null,
      status: "OPEN",
    },
  });
  safeNotifyAdmin({
    kind: "SUPPORT_TICKET",
    title: "New support ticket",
    body: input.subject,
    href: "/students",
    metadata: { ticketId: ticket.id, studentId },
  });
  return ticket;
}

export async function listTickets(studentId: string) {
  return prisma.supportTicket.findMany({
    where: { studentId },
    orderBy: { createdAt: "desc" },
  });
}
