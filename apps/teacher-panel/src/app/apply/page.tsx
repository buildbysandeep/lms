import Link from "next/link";
import { redirect } from "next/navigation";
import { brand } from "@lms/config";
import { getSession } from "@/lib/auth";
import { ApplyForm } from "./apply-form";

export const dynamic = "force-dynamic";

export default async function TeacherApplyPage() {
  const session = await getSession();
  if (session) redirect("/dashboard");

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden p-6">
      <div className="absolute inset-0 z-0">
        <div className="absolute left-[-5%] top-[-10%] h-[40%] w-[40%] rounded-full bg-primary-container/10 blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-5%] h-[35%] w-[35%] rounded-full bg-secondary-container/20 blur-[100px]" />
      </div>

      <section className="ghost-border relative z-10 grid w-full max-w-6xl grid-cols-1 overflow-hidden rounded-[2rem] bg-surface-container-lowest shadow-2xl md:grid-cols-2">
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-surface-container-low p-12 md:flex">
          <div className="z-10">
            <div className="mb-16 flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={brand.logos.markSm} alt="" width={40} height={40} className="h-10 w-10 shrink-0 rounded-xl" />
              <span className="font-headline text-2xl font-extrabold tracking-tight text-on-surface">
                {brand.panels.teacher.tagline}
              </span>
            </div>
            <h1 className="mb-6 font-headline text-5xl font-extrabold leading-[1.1] tracking-tight text-on-surface">
              Become an instructor
            </h1>
            <p className="max-w-md text-lg leading-relaxed text-on-surface-variant">
              Create your account, build your first course as a draft, and submit it for review. Our
              team approves new instructors before courses go live to keep quality high.
            </p>
          </div>
          <ul className="z-10 mt-12 space-y-3 text-sm font-semibold text-on-surface-variant">
            <li>• Build unlimited draft courses right away</li>
            <li>• Get approved, then publish to thousands of learners</li>
            <li>• Earn revenue with transparent payouts</li>
          </ul>
        </aside>

        <div className="flex flex-col justify-center bg-surface-container-lowest p-8 md:p-16">
          <header className="mb-8">
            <span className="font-headline text-xs font-bold uppercase tracking-widest text-primary">
              Instructor Application
            </span>
            <h2 className="mt-2 font-headline text-3xl font-extrabold text-on-surface">Apply to teach</h2>
            <p className="mt-2 text-sm text-on-surface-variant">
              Tell us a little about yourself to get started.
            </p>
          </header>

          <ApplyForm />

          <p className="mt-8 text-center text-sm text-on-surface-variant">
            Already have an instructor account?{" "}
            <Link className="font-bold text-primary hover:underline" href="/login">
              Sign in
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
