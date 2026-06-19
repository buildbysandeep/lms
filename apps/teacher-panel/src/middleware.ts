import { NextResponse, type NextRequest } from "next/server";
import { fetchPlatformStatus, isMaintenanceEnforced } from "@/lib/maintenance";

const PUBLIC_PATHS = ["/login", "/apply", "/forgot-password", "/reset-password", "/api/auth"];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname === "/maintenance" || pathname.startsWith("/maintenance/")) {
    return NextResponse.next();
  }

  const status = await fetchPlatformStatus();
  if (isMaintenanceEnforced(status)) {
    if (pathname !== "/maintenance") {
      return NextResponse.redirect(new URL("/maintenance", req.url));
    }
    return NextResponse.next();
  }

  if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) {
    return NextResponse.next();
  }
  const token = req.cookies.get("lms_teacher_token")?.value;
  if (!token && pathname !== "/") {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("from", pathname);
    return NextResponse.redirect(loginUrl);
  }
  if (!token && pathname === "/") {
    return NextResponse.redirect(new URL("/login", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)"],
};
