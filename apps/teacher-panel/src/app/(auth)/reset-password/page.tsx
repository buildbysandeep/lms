import { ResetForm } from "./reset-form";

export const dynamic = "force-dynamic";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const sp = await searchParams;
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-md rounded-3xl bg-surface-container-lowest p-8 shadow-xl">
        <span className="font-headline text-xs font-bold uppercase tracking-widest text-primary">
          Account recovery
        </span>
        <h1 className="mt-2 font-headline text-3xl font-extrabold text-on-surface">
          Set a new password
        </h1>
        <p className="mb-6 mt-2 text-sm text-on-surface-variant">
          Choose a strong password for your instructor account.
        </p>
        <ResetForm token={sp.token ?? ""} />
      </div>
    </main>
  );
}
