import Link from "next/link";
import { CheckCircle2, XCircle } from "lucide-react";
import { verifyEmailAction } from "../auth-actions";

export const dynamic = "force-dynamic";

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const result = token ? await verifyEmailAction(token) : { ok: false, error: "Missing verification token." };

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-md rounded-3xl bg-surface-container-lowest p-8 text-center shadow-xl">
        {result.ok ? (
          <>
            <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" />
            <h1 className="mt-4 font-headline text-2xl font-extrabold text-on-surface">
              Email verified
            </h1>
            <p className="mt-2 text-sm text-on-surface-variant">
              Your email is confirmed. You now have full access to your account.
            </p>
            <Link
              href="/dashboard"
              className="soul-gradient mt-6 inline-block rounded-full px-6 py-3 text-sm font-bold text-white"
            >
              Go to dashboard
            </Link>
          </>
        ) : (
          <>
            <XCircle className="mx-auto h-14 w-14 text-error" />
            <h1 className="mt-4 font-headline text-2xl font-extrabold text-on-surface">
              Verification failed
            </h1>
            <p className="mt-2 text-sm text-on-surface-variant">{result.error}</p>
            <Link
              href="/dashboard"
              className="mt-6 inline-block rounded-full border border-outline-variant/50 px-6 py-3 text-sm font-bold text-on-surface hover:bg-surface-container"
            >
              Back to dashboard
            </Link>
          </>
        )}
      </div>
    </main>
  );
}
