"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface Stats {
  total_users: number;
  active_users: number;
  total_battles: number;
  today_battles: number;
  today_new_users: number;
  pending_reports: number;
  total_badges: number;
}

function Skeleton() {
  return <div className="h-5 w-20 bg-zinc-800 rounded animate-pulse" />;
}

const CARDS = [
  {
    key: "total_users" as keyof Stats,
    label: "총 유저",
    subKey: "active_users" as keyof Stats,
    subLabel: "활성",
    color: "sky",
    icon: (
      <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a4 4 0 00-5-3.87M9 20H4v-2a4 4 0 015-3.87m6-4.13a4 4 0 11-8 0 4 4 0 018 0zm6 0a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
  },
  {
    key: "today_new_users" as keyof Stats,
    label: "오늘 신규 가입",
    color: "emerald",
    icon: (
      <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
      </svg>
    ),
  },
  {
    key: "today_battles" as keyof Stats,
    label: "오늘 배틀",
    subKey: "total_battles" as keyof Stats,
    subLabel: "전체",
    color: "violet",
    icon: (
      <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    ),
  },
  {
    key: "pending_reports" as keyof Stats,
    label: "대기 중 신고",
    color: "red",
    href: "/admin/reports",
    icon: (
      <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
      </svg>
    ),
  },
  {
    key: "total_badges" as keyof Stats,
    label: "배지 종류",
    color: "amber",
    href: "/admin/badges",
    icon: (
      <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
      </svg>
    ),
  },
];

const colorMap: Record<string, { bg: string; text: string; border: string }> = {
  sky:     { bg: "bg-sky-500/10",    text: "text-sky-400",    border: "border-sky-500/20" },
  emerald: { bg: "bg-emerald-500/10", text: "text-emerald-400", border: "border-emerald-500/20" },
  violet:  { bg: "bg-violet-500/10",  text: "text-violet-400",  border: "border-violet-500/20" },
  red:     { bg: "bg-red-500/10",     text: "text-red-400",     border: "border-red-500/20" },
  amber:   { bg: "bg-amber-500/10",   text: "text-amber-400",   border: "border-amber-500/20" },
};

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/stats")
      .then((r) => r.json())
      .then(setStats)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      {/* 헤더 */}
      <div className="mb-8">
        <h1 className="text-xl font-semibold text-zinc-100">대시보드</h1>
        <p className="text-sm text-zinc-500 mt-1">서비스 현황을 한눈에 확인하세요.</p>
      </div>

      {/* 통계 카드 */}
      <div className="grid grid-cols-2 xl:grid-cols-3 gap-4 mb-8">
        {CARDS.map((card) => {
          const c = colorMap[card.color];
          const CardWrapper = card.href ? Link : "div";
          return (
            <CardWrapper
              key={card.key}
              href={card.href ?? "#"}
              className={`group relative bg-zinc-900/50 border rounded-xl p-5 transition-all duration-200 ${
                card.href ? "hover:bg-zinc-900 cursor-pointer" : ""
              } ${
                card.key === "pending_reports" && (stats?.pending_reports ?? 0) > 0
                  ? "border-red-500/40 shadow-[0_0_16px_rgba(239,68,68,0.1)]"
                  : "border-zinc-800/60 hover:border-zinc-700"
              }`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className={`w-9 h-9 rounded-lg ${c.bg} border ${c.border} flex items-center justify-center ${c.text} relative`}>
                  {card.icon}
                  {card.key === "pending_reports" && !loading && (stats?.pending_reports ?? 0) > 0 && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
                  )}
                </div>
                {card.href && (
                  <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} className="text-zinc-600 group-hover:text-zinc-400 transition-colors mt-1">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                )}
              </div>
              <p className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider mb-1.5">{card.label}</p>
              {loading ? (
                <div className="h-8 w-16 bg-zinc-800 rounded-lg animate-pulse" />
              ) : (
                <p className="text-3xl font-bold text-zinc-100 tabular-nums">
                  {(stats?.[card.key] ?? 0).toLocaleString()}
                </p>
              )}
              {card.subKey && (
                <p className="text-xs text-zinc-600 mt-1.5">
                  {card.subLabel}{" "}
                  {loading ? (
                    <span className="inline-block w-8 h-3 bg-zinc-800 rounded animate-pulse align-middle" />
                  ) : (
                    <span className="text-zinc-400">{(stats?.[card.subKey] ?? 0).toLocaleString()}</span>
                  )}
                </p>
              )}
            </CardWrapper>
          );
        })}
      </div>

      {/* 퀵 링크 */}
      <div className="bg-zinc-900/50 border border-zinc-800/60 rounded-xl p-5">
        <p className="text-sm font-medium text-zinc-400 mb-4">빠른 이동</p>
        <div className="grid grid-cols-3 gap-3">
          {[
            { href: "/admin/users", label: "유저 관리", desc: "밴 · 포인트 · 역할" },
            { href: "/admin/badges", label: "배지 관리", desc: "생성 · 지급 · 삭제" },
            { href: "/admin/reports", label: "신고 처리", desc: "대기 신고 검토" },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group flex flex-col gap-1 p-4 bg-zinc-800/40 hover:bg-zinc-800/80 border border-zinc-700/40 hover:border-zinc-700 rounded-xl transition-all"
            >
              <span className="text-sm font-medium text-zinc-200 group-hover:text-white transition-colors">{item.label}</span>
              <span className="text-xs text-zinc-500">{item.desc}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
