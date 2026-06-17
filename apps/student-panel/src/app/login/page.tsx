import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { LoginForm } from "./login-form";
import { ArrowRight } from "lucide-react";
import { brand } from "@lms/config";

export const dynamic = "force-dynamic";

export default async function StudentLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string }>;
}) {
  const session = await getSession();
  const params = await searchParams;
  if (session) redirect(params.from || "/dashboard");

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
              Learn without limits. Grow every day.
            </h1>
            <p className="max-w-md text-lg leading-relaxed text-on-surface-variant">
              Unlock 5,000+ expert-led courses, build portfolio-worthy projects, and earn verifiable
              certificates that move your career forward.
            </p>
          </div>
          <div className="z-10 mt-12">
            <div className="mb-4 flex -space-x-3">
              {["Alex+R", "Emma+K", "Noah+T"].map((seed, i) => (
                <div
                  key={seed}
                  className="h-12 w-12 overflow-hidden rounded-full border-4 border-surface-container-low"
                  style={{
                    backgroundImage: `url(https://api.dicebear.com/7.x/initials/svg?seed=${seed}&backgroundColor=004ac6&textColor=ffffff)`,
                    backgroundSize: "cover",
                    zIndex: 3 - i,
                  }}
                />
              ))}
              <div className="flex h-12 w-12 items-center justify-center rounded-full border-4 border-surface-container-low bg-primary-fixed text-xs font-bold text-on-primary-fixed">
                +2m
              </div>
            </div>
            <p className="text-sm font-semibold text-on-surface-variant">
              Join 2M+ learners mastering new skills on {brand.displayName}.
            </p>
          </div>
          <div className="absolute -bottom-20 -right-20 h-80 w-80 rounded-full bg-primary/5 blur-3xl" />
        </aside>

        <div className="flex flex-col justify-center bg-surface-container-lowest p-8 md:p-16">
          <header className="mb-10">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-headline text-xs font-bold uppercase tracking-widest text-primary">
                Student Portal
              </span>
              {/* <span className="ghost-border flex items-center gap-2 rounded-full bg-surface-container-high px-3 py-1.5">
                <span className="text-[10px] font-bold uppercase tracking-tighter text-on-surface-variant">
                  Demo student
                </span>
                <ArrowRight className="h-3 w-3 text-primary" />
              </span> */}
            </div>
            <h2 className="font-headline text-3xl font-extrabold text-on-surface">Welcome back</h2>
            <p className="mt-2 text-sm text-on-surface-variant">
              Sign in to pick up right where you left off.
            </p>
          </header>

          <LoginForm redirectTo={params.from ?? "/dashboard"} />

          <p className="mt-10 text-center text-sm text-on-surface-variant">
            New to {brand.displayName}?{" "}
            <Link className="font-bold text-primary hover:underline" href="/signup">
              Create an account
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
