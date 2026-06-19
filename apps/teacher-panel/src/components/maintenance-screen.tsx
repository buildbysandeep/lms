import Link from "next/link";
import { brand } from "@lms/config";
import { BookOpen, Clock, Mail, Sparkles, Wrench } from "lucide-react";

type Props = {
  siteName: string;
  supportEmail: string;
  message: string;
};

export function MaintenanceScreen({ siteName, supportEmail, message }: Props) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-6 py-16">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-[-15%] top-[-20%] h-[55%] w-[55%] rounded-full bg-primary/15 blur-[120px]" />
        <div className="absolute bottom-[-25%] right-[-10%] h-[50%] w-[50%] rounded-full bg-secondary-container/40 blur-[100px]" />
      </div>

      <div className="relative w-full max-w-lg text-center">
        <div className="mx-auto mb-8 flex h-20 w-20 items-center justify-center rounded-3xl soul-gradient shadow-lg shadow-primary/25">
          <Wrench className="h-9 w-9 text-white" />
        </div>

        <span className="mb-4 inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-primary">
          <Sparkles className="h-3 w-3" /> {brand.panels.teacher.productLabel}
        </span>

        <h1 className="font-headline text-4xl font-extrabold tracking-tight text-on-surface md:text-5xl">
          Instructor portal on pause
        </h1>

        <p className="mt-5 text-lg leading-relaxed text-on-surface-variant">{message}</p>

        <div className="mt-10 space-y-4 rounded-2xl border border-outline-variant/40 bg-surface-container-lowest/80 p-6 text-left shadow-soft backdrop-blur">
          <div className="flex items-start gap-3">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div>
              <p className="font-headline text-sm font-bold text-on-surface">Scheduled maintenance</p>
              <p className="mt-1 text-sm text-on-surface-variant">
                {siteName || brand.legalName} is briefly offline for improvements. Your courses, earnings,
                and student data remain secure.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <BookOpen className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div>
              <p className="font-headline text-sm font-bold text-on-surface">Please check back shortly</p>
              <p className="mt-1 text-sm text-on-surface-variant">
                We&apos;ll reopen the instructor portal as soon as maintenance is complete. Thank you for
                your patience.
              </p>
            </div>
          </div>
        </div>

        <p className="mt-8 text-sm text-on-surface-variant">
          Questions?{" "}
          <Link
            href={`mailto:${supportEmail}`}
            className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
          >
            <Mail className="h-4 w-4" />
            {supportEmail}
          </Link>
        </p>
      </div>
    </div>
  );
}
