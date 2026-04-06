import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token as { onboardingDone?: boolean; role?: string } | null;
    const { pathname } = req.nextUrl;

    // /admin 가드: 어드민 역할 필요
    if (pathname.startsWith("/admin")) {
      if (!token || token.role !== "admin") {
        return NextResponse.redirect(new URL("/", req.url));
      }
      return NextResponse.next();
    }

    const isOnboarding = pathname === "/onboarding";

    // 로그인됐지만 온보딩 미완료 → /onboarding으로
    if (token && token.onboardingDone === false && !isOnboarding) {
      return NextResponse.redirect(new URL("/onboarding", req.url));
    }

    // 온보딩 완료된 유저가 /onboarding 접근 → 홈으로
    if (token && token.onboardingDone === true && isOnboarding) {
      return NextResponse.redirect(new URL("/", req.url));
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: () => true,
    },
  }
);

export const config = {
  matcher: ["/", "/battle/:path*", "/twenty", "/leaderboard", "/profile", "/onboarding", "/admin/:path*"],
};
