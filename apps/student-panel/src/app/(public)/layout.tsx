import Link from "next/link";
import { Search } from "lucide-react";
import { brand } from "@lms/config";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 w-full border-b border-outline-variant/40 bg-surface-container-lowest/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <Link href="/home" className="flex items-center gap-2">
            <img
              src={brand.logos.markSm}
              alt=""
              width={36}
              height={36}
              className="h-9 w-9 shrink-0 rounded-xl"
            />
            <span className="font-headline text-xl font-extrabold tracking-tight text-on-surface">
              {brand.displayName}
            </span>
          </Link>

          <nav className="hidden items-center gap-6 md:flex">
            <Link
              href="/catalog"
              className="text-sm font-semibold text-on-surface-variant hover:text-primary"
            >
              Browse Courses
            </Link>
            <Link
              href="/help"
              className="text-sm font-semibold text-on-surface-variant hover:text-primary"
            >
              Help Center
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/catalog"
              className="hidden items-center gap-2 rounded-full bg-surface-container-high px-4 py-2 text-sm font-semibold md:inline-flex"
            >
              <Search className="h-4 w-4" />
              Search
            </Link>
            {session ? (
              <Link
                href="/dashboard"
                className="soul-gradient rounded-full px-5 py-2 text-sm font-bold text-white shadow-md"
              >
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-full px-4 py-2 text-sm font-bold text-on-surface hover:bg-surface-container-high"
                >
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  className="soul-gradient rounded-full px-5 py-2 text-sm font-bold text-white shadow-md"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>
      <main>{children}</main>
      <footer className="border-t border-outline-variant/40 bg-surface-container-low">
        <div className="mx-auto max-w-7xl px-6 py-12 text-sm text-on-surface-variant">
          <div className="grid gap-8 md:grid-cols-4">
            <div>
              <div className="mb-3 flex items-center gap-2">
                <img
                  src={brand.logos.markSm}
                  alt=""
                  width={32}
                  height={32}
                  className="h-8 w-8 shrink-0 rounded-lg"
                />
                <span className="font-headline text-lg font-extrabold text-on-surface">
                  {brand.displayName}
                </span>
              </div>
              <p>{brand.defaultDescription}</p>
            </div>
            <div>
              <h4 className="mb-2 font-headline text-sm font-bold text-on-surface">Learn</h4>
              <ul className="space-y-1">
                <li>
                  <Link href="/catalog" className="hover:text-primary">Catalog</Link>
                </li>
                <li>
                  <Link href="/help" className="hover:text-primary">Help Center</Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="mb-2 font-headline text-sm font-bold text-on-surface">Account</h4>
              <ul className="space-y-1">
                <li>
                  <Link href="/login" className="hover:text-primary">Sign in</Link>
                </li>
                <li>
                  <Link href="/signup" className="hover:text-primary">Get started</Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="mb-2 font-headline text-sm font-bold text-on-surface">Company</h4>
              <p>{brand.copyright.line(new Date().getFullYear())}</p>
              <ul className="mt-2 space-y-1">
                <li><Link href="/terms" className="hover:text-primary">Terms of Service</Link></li>
                <li><Link href="/privacy" className="hover:text-primary">Privacy Policy</Link></li>
              </ul>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
