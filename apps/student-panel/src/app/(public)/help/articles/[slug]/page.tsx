import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen, Clock, Eye } from "lucide-react";
import { apiGet } from "@/lib/api";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

type Article = {
  article: {
    id: string;
    slug: string;
    title: string;
    category: string;
    summary: string | null;
    body: string;
    views: number;
    updatedAt: string;
  };
};

export default async function HelpArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let data: Article;
  try {
    data = await apiGet<Article>(`/api/student/help/articles/${slug}`);
  } catch {
    notFound();
  }
  const a = data!.article;

  return (
    <article className="mx-auto max-w-3xl px-6 py-10">
      <Link
        href="/help"
        className="inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Help Center
      </Link>

      <header className="mt-6 space-y-3 border-b border-outline-variant/40 pb-6">
        <span className="chip bg-primary/10 text-primary">
          <BookOpen className="h-3 w-3" /> {a.category}
        </span>
        <h1 className="font-headline text-4xl font-extrabold leading-tight">{a.title}</h1>
        {a.summary && <p className="text-lg text-on-surface-variant">{a.summary}</p>}
        <div className="flex items-center gap-4 text-xs text-on-surface-variant">
          <span className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" /> Updated {formatDate(a.updatedAt)}
          </span>
          <span className="flex items-center gap-1.5">
            <Eye className="h-3.5 w-3.5" /> {a.views.toLocaleString()} views
          </span>
        </div>
      </header>

      <div className="prose prose-lg mt-8 max-w-none whitespace-pre-line text-on-surface-variant">
        {a.body}
      </div>

      <footer className="mt-10 surface-card p-6 text-center">
        <h3 className="font-headline text-lg font-extrabold">Still have questions?</h3>
        <p className="mt-1 text-sm text-on-surface-variant">
          Our support team is happy to help.
        </p>
        <Link
          href="/help"
          className="soul-gradient mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold text-white"
        >
          Contact support
        </Link>
      </footer>
    </article>
  );
}
