"use client";

import { signOut, useSession } from "next-auth/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

// SVG 아이콘 모음
const IcoUser = () => (
  <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z" />
  </svg>
);

const IcoSword = () => (
  <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
  </svg>
);

const IcoTrophy = () => (
  <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M8 21h8m-4-4v4M5 3h14M5 3a7 7 0 007 7 7 7 0 007-7M5 3H3a2 2 0 000 4c0 2.21 1.79 4 4 4M19 3h2a2 2 0 010 4c0 2.21-1.79 4-4 4" />
  </svg>
);

const IcoAdmin = () => (
  <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
  </svg>
);

const IcoLogout = () => (
  <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
  </svg>
);

const IcoPt = () => (
  <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" className="text-yellow-400">
    <path d="M12 2l2.09 6.26L20 10l-5.91 1.74L12 22l-2.09-8.26L4 10l5.91-1.74L12 2z" />
  </svg>
);

export default function Navbar() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const user = session?.user as {
    username?: string;
    rankTier?: string;
    totalPoints?: number;
    image?: string;
    name?: string;
    email?: string;
    role?: string;
  } | undefined;

  const displayName = user?.username ?? user?.name ?? "유저";
  const initial = displayName[0]?.toUpperCase();

  const navLinks = [
    { href: "/", label: "홈" },
    { href: "/battle/setup", label: "배틀" },
    { href: "/twenty", label: "스무고개" },
    { href: "/leaderboard", label: "리더보드" },
    { href: "/community", label: "커뮤니티" },
    { href: "/profile", label: "프로필" },
  ];

  const menuItems = [
    { href: "/profile",      icon: <IcoUser />,   label: "내 프로필" },
    { href: "/battle/setup", icon: <IcoSword />,  label: "배틀 시작" },
    { href: "/leaderboard",  icon: <IcoTrophy />, label: "리더보드" },
    ...(user?.role === "admin" ? [{ href: "/admin", icon: <IcoAdmin />, label: "어드민 패널" }] : []),
  ];

  return (
    <nav className={`sticky top-0 z-50 border-b transition-all duration-300 ${
      scrolled
        ? "bg-[#08080f]/90 backdrop-blur-xl border-white/[0.05]"
        : "bg-transparent border-transparent"
    }`}>
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">

        {/* Left — Logo + Nav */}
        <div className="flex items-center gap-8">
          <Link href="/" className="shrink-0">
            <Image src="/logo-removebg.png" alt="왜요" width={72} height={28} className="object-contain translate-y-1" />
          </Link>

          {session && (
            <div className="hidden sm:flex items-center gap-1">
              {navLinks.map((link) => {
                const active =
                  link.href === "/"
                    ? pathname === "/"
                    : link.href === "/battle/setup"
                    ? pathname.startsWith("/battle")
                    : link.href === "/community"
                    ? pathname.startsWith("/community")
                    : link.href === "/twenty"
                    ? pathname.startsWith("/twenty")
                    : pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`relative px-4 py-2 text-sm font-medium transition-colors rounded-lg ${
                      active ? "text-white" : "text-white/40 hover:text-white/80"
                    }`}
                  >
                    {link.label}
                    {active && (
                      <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-4 h-[2px] bg-sky-400 rounded-full" />
                    )}
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Right */}
        <div className="flex items-center gap-3">
          {session ? (
            <>
              {/* Points */}
              {user?.totalPoints !== undefined && (
                <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.07]">
                  <IcoPt />
                  <span className="text-xs font-bold text-white/70">{user.totalPoints.toLocaleString()}</span>
                  <span className="text-[10px] text-white/30">pt</span>
                </div>
              )}

              {/* Avatar + dropdown */}
              <div className="relative">
                <button
                  onClick={() => setOpen((v) => !v)}
                  className={`flex items-center gap-2.5 pl-1 pr-3 py-1 rounded-xl transition-all ${
                    open ? "bg-white/[0.08]" : "hover:bg-white/[0.05]"
                  }`}
                >
                  {user?.image ? (
                    <img src={user.image} alt="" className="w-8 h-8 rounded-full ring-1 ring-white/10" />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-sky-600/30 border border-sky-500/30 flex items-center justify-center text-xs font-black text-sky-300">
                      {initial}
                    </div>
                  )}
                  <span className="hidden sm:block text-sm text-white/60 font-medium max-w-[90px] truncate">
                    {displayName}
                  </span>
                  <svg
                    className={`w-3 h-3 text-white/20 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
                    fill="none" stroke="currentColor" viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {open && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
                    <div className="absolute right-0 top-full mt-2 w-60 bg-[#0c0c17] border border-white/[0.08] rounded-2xl shadow-[0_8px_40px_rgba(0,0,0,0.6)] overflow-hidden z-20">
                      {/* User info */}
                      <div className="px-4 py-4 border-b border-white/[0.06]">
                        <div className="flex items-center gap-3 mb-3">
                          {user?.image ? (
                            <img src={user.image} alt="" className="w-10 h-10 rounded-full ring-1 ring-white/10" />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-sky-600/30 border border-sky-500/30 flex items-center justify-center text-sm font-black text-sky-300">
                              {initial}
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-bold text-white truncate">{displayName}</div>
                            <div className="text-[11px] text-white/30 truncate">{user?.email}</div>
                          </div>
                        </div>
                        {(user?.totalPoints !== undefined || user?.rankTier) && (
                          <div className="flex items-center gap-2">
                            {user?.totalPoints !== undefined && (
                              <span className="text-xs font-bold text-yellow-400 bg-yellow-400/10 border border-yellow-400/15 px-2.5 py-1 rounded-lg">
                                {user.totalPoints.toLocaleString()} pt
                              </span>
                            )}
                            {user?.rankTier && (
                              <span className="text-xs text-white/30 bg-white/[0.04] px-2.5 py-1 rounded-lg border border-white/[0.06]">
                                {user.rankTier}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Menu */}
                      <div className="p-2 space-y-0.5">
                        {menuItems.map((item) => (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setOpen(false)}
                            className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/[0.05] text-sm text-white/50 hover:text-white transition-colors"
                          >
                            <span className="text-white/30">{item.icon}</span>
                            <span>{item.label}</span>
                          </Link>
                        ))}
                      </div>

                      {/* Logout */}
                      <div className="p-2 border-t border-white/[0.05]">
                        <button
                          onClick={() => { setOpen(false); signOut({ callbackUrl: "/" }); }}
                          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/[0.04] text-sm text-white/30 hover:text-white/60 transition-colors"
                        >
                          <span className="text-white/20"><IcoLogout /></span>
                          <span>로그아웃</span>
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </>
          ) : pathname !== "/login" ? (
            <Link
              href="/login"
              className="px-5 py-2 bg-sky-500 hover:bg-sky-400 active:scale-95 text-white font-semibold text-sm rounded-xl transition-all shadow-[0_0_20px_rgba(14,165,233,0.25)]"
            >
              시작하기
            </Link>
          ) : null}
        </div>
      </div>

      {/* Mobile nav */}
      {session && (
        <div className="sm:hidden flex items-center gap-1 px-4 pb-2.5 border-t border-white/[0.04] pt-2">
          {navLinks.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : link.href === "/battle/setup"
                ? pathname.startsWith("/battle")
                : pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  active ? "text-white bg-white/[0.07]" : "text-white/40 hover:text-white"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>
      )}
    </nav>
  );
}
