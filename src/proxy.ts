import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { defaultLocale, isLocale } from "@/i18n/config";
import { hasPermission, normalizeAdminRole, type Permission } from "@/lib/rbac";

const permissionRoutes: Array<[string, Permission]> = [
  ["/admin/super-admin", "system.manage"],
  ["/admin/users", "users.manage"],
  ["/admin/settings", "system.manage"],
  ["/admin/stations", "stations.manage"],
  ["/admin/content", "content.manage"],
  ["/admin/podcasts", "content.manage"],
  ["/admin/cms", "content.manage"],
  ["/admin/announcements", "content.manage"],
  ["/admin/notifications", "content.manage"],
  ["/admin/media", "media.manage"],
  ["/admin/classifieds", "commercial.manage"],
  ["/admin/data-requests", "licenses.manage"],
  ["/admin/monetization-overview", "commercial.manage"],
  ["/admin/inquiries", "inquiries.manage"],
  ["/admin/reconnections", "community.manage"],
  ["/admin/diaspora", "community.manage"],
  ["/studio/live-meter", "media.manage"],
  ["/api/admin/users", "users.manage"],
  ["/api/admin/settings", "system.manage"],
  ["/api/admin/stations", "stations.manage"],
  ["/api/admin/content", "content.manage"],
  ["/api/admin/schedule", "content.manage"],
  ["/api/admin/announcements", "content.manage"],
  ["/api/admin/notifications", "content.manage"],
  ["/api/admin/upload", "media.manage"],
  ["/api/admin/classifieds", "commercial.manage"],
  ["/api/admin/data-requests", "licenses.manage"],
  ["/api/admin/monetization-overview", "commercial.manage"],
  ["/api/admin/commercial-workflow", "commercial.manage"],
  ["/api/admin/inquiries", "inquiries.manage"],
  ["/api/admin/reconnections", "community.manage"],
  ["/api/admin/diaspora", "community.manage"],
];

async function protectAdministration(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/admin/login" || pathname.startsWith("/api/auth/"))
    return NextResponse.next();
  const token = request.cookies.get("rp_admin_session")?.value;
  if (!token)
    return pathname.startsWith("/api/")
      ? NextResponse.json(
          { error: "Authentication required." },
          { status: 401 },
        )
      : NextResponse.redirect(new URL("/admin/login", request.url));
  try {
    const secret = new TextEncoder().encode(
      process.env.SESSION_SECRET || "development-only-change-me",
    );
    const { payload } = await jwtVerify(token, secret);
    const role = normalizeAdminRole(payload.role);
    const permission = permissionRoutes.find(
      ([prefix]) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    )?.[1];
    if (!role || (permission && !hasPermission(role, permission)))
      return pathname.startsWith("/api/")
        ? NextResponse.json(
            { error: "Your assigned role does not permit this operation." },
            { status: 403 },
          )
        : NextResponse.redirect(
            new URL("/admin?permission=denied", request.url),
          );
    return NextResponse.next();
  } catch {
    return pathname.startsWith("/api/")
      ? NextResponse.json(
          { error: "Authentication required." },
          { status: 401 },
        )
      : NextResponse.redirect(new URL("/admin/login", request.url));
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/studio") ||
    pathname.startsWith("/api/admin")
  )
    return protectAdministration(request);
  const first = pathname.split("/")[1];
  if (isLocale(first)) {
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-radio-pacis-pathname", pathname);
    const response = NextResponse.next({
      request: { headers: requestHeaders },
    });
    response.cookies.set("NEXT_LOCALE", first, {
      path: "/",
      maxAge: 31536000,
      sameSite: "lax",
    });
    return response;
  }
  const saved = request.cookies.get("NEXT_LOCALE")?.value;
  const locale = saved && isLocale(saved) ? saved : defaultLocale;
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}
export const config = {
  matcher: [
    "/admin/:path*",
    "/studio/:path*",
    "/api/admin/:path*",
    "/((?!api|admin|studio|_next|.*\\..*|robots.txt|sitemap.xml).*)",
  ],
};
