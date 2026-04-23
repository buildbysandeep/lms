import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { SignupForm } from "./signup-form";
import { Sparkles, ShieldCheck, Trophy } from "lucide-react";
import { brand } from "@lms/config";

export const dynamic = "force-dynamic";

export default async function StudentSignupPage() {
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
            <Link href="/home" className="mb-16 flex items-center gap-3">
              <img
                src={brand.logos.markSm}
                alt=""
                width={40}
                height={40}
                className="h-10 w-10 shrink-0 rounded-xl"
              />
              <span className="font-headline text-2xl font-extrabold tracking-tight text-on-surface">
                {brand.displayName}
              </span>
            </Link>
            <h1 className="mb-6 font-headline text-5xl font-extrabold leading-[1.1] tracking-tight text-on-surface">
              Your next skill unlock is one account away.
            </h1>
            <p className="max-w-md text-lg leading-relaxed text-on-surface-variant">
              Build in public, track your progress, and earn certificates recognized by top teams.
            </p>

            <div className="mt-10 space-y-4">
              {[
                { Icon: Sparkles, title: "5,000+ courses", desc: "Across design, engineering, business, and more" },
                { Icon: ShieldCheck, title: "14-day refund window", desc: "Risk-free learning on every paid course" },
                { Icon: Trophy, title: "Verified certificates", desc: "Share credentials directly to LinkedIn" },
              ].map((f) => (
                <div key={f.title} className="flex items-start gap-4">
                  <div className="soul-gradient flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
                    <f.Icon className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <p className="font-headline font-bold text-on-surface">{f.title}</p>
                    <p className="text-sm text-on-surface-variant">{f.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="absolute -bottom-20 -right-20 h-80 w-80 rounded-full bg-primary/5 blur-3xl" />
        </aside>

        <div className="flex flex-col justify-center bg-surface-container-lowest p-8 md:p-16">
          <header className="mb-8">
            <span className="font-headline text-xs font-bold uppercase tracking-widest text-primary">
              Create Account
            </span>
            <h2 className="mt-2 font-headline text-3xl font-extrabold text-on-surface">
              Start your learning journey
            </h2>
            <p className="mt-2 text-sm text-on-surface-variant">
              Free to join. Upgrade anytime for premium content.
            </p>
          </header>

          <SignupForm />

          <p className="mt-8 text-center text-sm text-on-surface-variant">
            Already have an account?{" "}
            <Link className="font-bold text-primary hover:underline" href="/login">
              Sign in
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
