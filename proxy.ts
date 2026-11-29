// proxy.ts
import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { BUILDING } from "@/app/lib/flags";

async function proxy(req: NextRequest) {
  const url = req.nextUrl;
  const { pathname } = url;

  const base = NextResponse.next();
  const redirect = (to: string) => NextResponse.redirect(new URL(to, url.origin));

  const adminGuard = async () => {
    const authUrl = process.env.NEXTAUTH_URL || process.env.AUTH_URL;
    const token = await getToken({
      req,
      secret: process.env.AUTH_SECRET,
      secureCookie: authUrl ? authUrl.startsWith("https:") : url.protocol === "https:",
    });
    return token?.role === "ADMIN" ? base : redirect("/login");
  };

  // Upload: immer Admin
  if (pathname.startsWith("/api/upload")) {
    return adminGuard();
  }

  // Admin pages: immer Admin
  if (pathname.startsWith("/admin")) {
    return adminGuard();
  }

  // Products / Jobs: GET öffentlich, sonst Admin
  if (pathname.startsWith("/api/products")) {
    if (req.method === "GET") return base;
    return adminGuard();
  }

  if (pathname.startsWith("/api/jobs")) {
    if (req.method === "GET") return base;
    return adminGuard();
  }

  if (pathname.startsWith("/api/about")) {
    if (pathname === "/api/about" && req.method === "GET") return base;
    return adminGuard();
  }

  if (pathname.startsWith("/api/events")) {
    if (req.method === "GET") return base;
    return adminGuard();
  }

  if (BUILDING && pathname === "/") {
    return NextResponse.redirect(new URL("/building", url.origin));
  }

  return base;
}

export default proxy;

export const config = {
  matcher: [
    // `/api/upload` bleibt ausserhalb des NextAuth-Proxys, da multipart-Requests
    // dort sonst einen gelockten/disturbed Body bekommen koennen.
    // Route ist noch durch withAdminGuard gesichert.
    "/((?!api/upload|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|images|fonts).*)",
  ],
};
