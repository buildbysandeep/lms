import Link from "next/link";
import { Award, Download, ExternalLink, Share2 } from "lucide-react";
import { apiGet } from "@/lib/api";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

type Cert = {
  id: string;
  certificateNumber: string;
  title: string;
  issuedAt: string;
  shareUrl: string | null;
  pdfUrl: string | null;
  skills: string[];
  course: {
    id: string;
    slug: string;
    title: string;
    thumbnailUrl: string | null;
    category: string | null;
    instructorName: string;
  };
};

type Resp = {
  items: Cert[];
  stats: { earned: number; enrolled: number; completed: number; inProgress: number };
};

export default async function CertificatesPage() {
  const data = await apiGet<Resp>("/api/student/certificates");

  return (
    <div className="space-y-8">
      <header>
        <p className="text-xs font-bold uppercase tracking-widest text-primary">Credentials</p>
        <h1 className="font-headline text-4xl font-extrabold">Your certificates</h1>
        <p className="mt-1 text-on-surface-variant">
          Share your accomplishments and keep track of your learning milestones.
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-4">
        {[
          { label: "Earned", value: data.stats.earned },
          { label: "Completed courses", value: data.stats.completed },
          { label: "In progress", value: data.stats.inProgress },
          { label: "Total enrollments", value: data.stats.enrolled },
        ].map((s) => (
          <div key={s.label} className="surface-card p-5">
            <p className="font-headline text-3xl font-extrabold">{s.value}</p>
            <p className="text-xs font-semibold uppercase tracking-widest text-on-surface-variant">
              {s.label}
            </p>
          </div>
        ))}
      </div>

      {data.items.length === 0 ? (
        <div className="surface-card p-12 text-center">
          <Award className="mx-auto h-10 w-10 text-primary" />
          <h3 className="mt-3 font-headline text-lg font-extrabold">No certificates yet</h3>
          <p className="mt-1 text-sm text-on-surface-variant">
            Complete a course to earn your first verifiable certificate.
          </p>
          <Link
            href="/my-courses"
            className="soul-gradient mt-5 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold text-white"
          >
            Go to my courses
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {data.items.map((c) => (
            <div key={c.id} className="surface-card overflow-hidden">
              <div className="soul-gradient relative px-6 py-8 text-white">
                <Award className="mb-3 h-8 w-8" />
                <p className="text-xs font-semibold uppercase tracking-widest text-white/70">
                  Certificate of completion
                </p>
                <h3 className="mt-1 font-headline text-xl font-extrabold">{c.title}</h3>
                <p className="mt-2 text-sm text-white/85">{c.course.category}</p>
                <p className="mt-6 text-xs text-white/80">
                  Issued {formatDate(c.issuedAt)} · #{c.certificateNumber}
                </p>
              </div>
              <div className="p-5">
                <p className="text-xs text-on-surface-variant">
                  Completed under instruction of <strong>{c.course.instructorName}</strong>.
                </p>
                {c.skills.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {c.skills.map((s) => (
                      <span key={s} className="chip bg-primary/10 text-primary">
                        {s}
                      </span>
                    ))}
                  </div>
                )}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {c.pdfUrl && (
                    <a
                      href={c.pdfUrl}
                      target="_blank"
                      rel="noopener"
                      className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-xs font-bold text-on-primary"
                    >
                      <Download className="h-3.5 w-3.5" /> Download PDF
                    </a>
                  )}
                  {c.shareUrl && (
                    <a
                      href={c.shareUrl}
                      target="_blank"
                      rel="noopener"
                      className="inline-flex items-center gap-2 rounded-full border border-outline-variant px-4 py-2 text-xs font-bold"
                    >
                      <Share2 className="h-3.5 w-3.5" /> Share
                    </a>
                  )}
                  <Link
                    href={`/courses/${c.course.slug}`}
                    className="inline-flex items-center gap-2 rounded-full border border-outline-variant px-4 py-2 text-xs font-bold"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> View course
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
