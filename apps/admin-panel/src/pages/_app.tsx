import type { AppProps } from "next/app";
import { useEffect, useState } from "react"; import { useRouter } from "next/router"; import { QueryClient, QueryClientProvider } from "@tanstack/react-query"; import { Toaster } from "sonner"; import { TooltipProvider } from "@lms/ui";
import { Inter, JetBrains_Mono, Manrope } from "next/font/google";
import { AuthProvider, useAuth } from "@/lib/auth-context";
import { AdminLayout } from "@/components/shell/layout";
import { ErrorBoundary } from "@/components/shell/error-boundary";
import "@/styles/globals.css";

// Same fonts as the teacher & student panels (kept in sync with packages/config/src/fonts.ts).
const inter = Inter({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-headline", display: "swap" });
const jetbrainsMono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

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
  const isPublicRoute =
    router.pathname === "/login" ||
    router.pathname === "/forgot-password" ||
    router.pathname === "/reset-password";

  useEffect(() => {
    if (!loading && !user && !isPublicRoute) {
      const from = router.asPath && router.asPath !== "/" ? router.asPath : "/dashboard";
      void router.replace(`/login?from=${encodeURIComponent(from)}`);
    }
  }, [isPublicRoute, loading, router, user]);

  if (isPublicRoute) {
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
    <div className={`${inter.variable} ${manrope.variable} ${jetbrainsMono.variable} font-body`}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <TooltipProvider delayDuration={100}>
            <ErrorBoundary>
              <AuthGate>
                <Component {...pageProps} />
              </AuthGate>
            </ErrorBoundary>
            <ClientToaster />
          </TooltipProvider>
        </AuthProvider>
      </QueryClientProvider>
    </div>
  );
}
