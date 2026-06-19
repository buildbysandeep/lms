import Link from "next/link";
import { brand } from "@lms/config";
import { Clock, GraduationCap, Mail, Sparkles, Wrench } from "lucide-react";

type Props = {
  siteName: string;
  supportEmail: string;
  message: string;
  panelLabel: string;
};

export function MaintenanceScreen({ siteName, supportEmail, message, panelLabel }: Props) {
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
          <Sparkles className="h-3 w-3" /> {panelLabel}
        </span>

        <h1 className="font-headline text-4xl font-extrabold tracking-tight text-on-surface md:text-5xl">
          We&apos;ll be back soon
        </h1>

        <p className="mt-5 text-lg leading-relaxed text-on-surface-variant">{message}</p>

        <div className="mt-10 space-y-4 rounded-2xl border border-outline-variant/40 bg-surface-container-lowest/80 p-6 text-left shadow-soft backdrop-blur">
          <div className="flex items-start gap-3">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div>
              <p className="font-headline text-sm font-bold text-on-surface">Thanks for your patience</p>
              <p className="mt-1 text-sm text-on-surface-variant">
                {siteName || brand.legalName} is temporarily unavailable while we upgrade the platform.
                Your progress, enrollments, and account data are safe.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <GraduationCap className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div>
              <p className="font-headline text-sm font-bold text-on-surface">Learning continues soon</p>
              <p className="mt-1 text-sm text-on-surface-variant">
                Please wait a little while and try again. We appreciate you being part of our community.
              </p>
            </div>
          </div>
        </div>

        <p className="mt-8 text-sm text-on-surface-variant">
          Need help?{" "}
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
