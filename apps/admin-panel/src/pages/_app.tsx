import type { AppProps } from "next/app";
import { useEffect, useState } from "react"; import { useRouter } from "next/router"; import { QueryClient, QueryClientProvider } from "@tanstack/react-query"; import { Toaster } from "sonner"; import { TooltipProvider } from "@lms/ui";
import { AuthProvider, useAuth } from "@/lib/auth-context";
import { AdminLayout } from "@/components/shell/layout";
import "@/styles/globals.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 30_000,
    },
  },
});

function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const isLoginRoute = router.pathname === "/login";

  useEffect(() => {
    if (!loading && !user && !isLoginRoute) {
      const from = router.asPath && router.asPath !== "/" ? router.asPath : "/dashboard";
      void router.replace(`/login?from=${encodeURIComponent(from)}`);
    }
  }, [isLoginRoute, loading, router, user]);

  if (isLoginRoute) {
    return <>{children}</>;
  }

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-surface">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-sm text-on-surface-variant">Loading admin console...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return <AdminLayout>{children}</AdminLayout>;
}

function ClientToaster() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(true);
  }, []);
  if (!ready) return null;
  return <Toaster richColors position="top-right" />;
}

export default function AdminApp({ Component, pageProps }: AppProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider delayDuration={100}>
          <AuthGate>
            <Component {...pageProps} />
          </AuthGate>
          <ClientToaster />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
