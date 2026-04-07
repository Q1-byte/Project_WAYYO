"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface LeaderEntry {
  username: string;
  avatar_url: string;
  total_points: number;
  rank_tier: string;
  win_count: number;
  loss_count: number;
  total_battles: number;
  badge_icons: string | null;
}

interface MyRank {
  username: string;
  avatar_url: string;
  total_points: number;
  rank_tier: string;
  win_count: number;
  loss_count: number;
  draw_count: number;
  total_battles: number;
  win_streak: number;
  max_win_streak: number;
  rank_position: number;
  badge_icons: string | null;
}

const TIER_STYLE: Record<string, { label: string; cls: string }> = {
  Bronze:   { label: "Bronze",   cls: "text-amber-700 bg-amber-700/15 border-amber-700/30" },
  Silver:   { label: "Silver",   cls: "text-zinc-400 bg-zinc-400/15 border-zinc-400/30" },
  Gold:     { label: "Gold",     cls: "text-yellow-400 bg-yellow-400/15 border-yellow-400/30" },
  Platinum: { label: "Platinum", cls: "text-teal-400 bg-teal-400/15 border-teal-400/30" },
  Diamond:  { label: "Diamond",  cls: "text-sky-400 bg-sky-400/15 border-sky-400/30" },
};

const TIER_NEXT: Record<string, number> = {
  Bronze: 500, Silver: 1500, Gold: 4000, Platinum: 10000, Diamond: Infinity,
};

export default function LeaderboardPage() {
  const { status } = useSession();
  const router = useRouter();
  const [tab, setTab] = useState<"total" | "weekly" | "me">("total");
  const [data, setData] = useState<{ total: LeaderEntry[]; weekly: LeaderEntry[]; myRank: MyRank | null } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === "unauthenticated") { router.replace("/login"); return; }
    if (status !== "authenticated") return;
    fetch("/api/leaderboard").then(r => r.json()).then(setData).finally(() => setLoading(false));
  }, [status, router]);

  const list = tab === "total" ? data?.total ?? [] : data?.weekly ?? [];

  return (
    <div className="min-h-screen px-4 py-10">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-black tracking-tight">리더보드</h1>
          <p className="text-white/30 text-sm mt-0.5">최고의 논리 전사</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-white/[0.04] border border-white/[0.08] p-1 rounded-xl mb-6">
          {([
            { key: "total", label: "전체 랭킹" },
            { key: "weekly", label: "이번 주" },
            { key: "me", label: "내 랭킹" },
          ] as const).map((t) => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${
                tab === t.key ? "bg-white/[0.08] text-white" : "text-white/30 hover:text/60"
              }`}>
              {t.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <span className="w-5 h-5 border-2 border-white/20 border-t-white/60 rounded-full animate-spin" />
          </div>
        ) : tab === "me" ? (
          /* 내 랭킹 */
          (() => {
            const me = data?.myRank;
            if (!me) return (
              <div className="text-center text-white/20 py-20">
                <div className="flex justify-center mb-3">
                  <svg width="40" height="40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.2} className="text-white/20">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <p className="text-sm">아직 배틀 기록이 없습니다.</p>
              </div>
            );
            const winRate = me.total_battles > 0 ? Math.round((me.win_count / me.total_battles) * 100) : 0;
            const nextTier = TIER_NEXT[me.rank_tier] ?? Infinity;
            const progress = nextTier === Infinity ? 100 : Math.min(100, Math.round((me.total_points / nextTier) * 100));
            const badges = me.badge_icons ? me.badge_icons.split(",") : [];
            return (
              <div className="space-y-3">
                {/* 순위 카드 */}
                <div className="bg-white/[0.04] border border-white/[0.08] rounded-2xl p-5 flex items-center gap-4">
                  <div className="text-4xl font-black text-yellow-400 w-16 text-center shrink-0">
                    #{me.rank_position}
                  </div>
                  {me.avatar_url ? (
                    <img src={me.avatar_url} alt="" className="w-16 h-16 rounded-full shrink-0 object-cover ring-2 ring-white/10" />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-white/[0.08] flex items-center justify-center text-2xl font-black shrink-0">
                      {me.username?.[0]?.toUpperCase()}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="font-black text-white text-base truncate">{me.username}</div>
                    <div className="mt-0.5">
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${(TIER_STYLE[me.rank_tier] ?? TIER_STYLE.Bronze).cls}`}>
                        {me.rank_tier}
                      </span>
                    </div>
                    {nextTier !== Infinity && (
                      <div className="mt-2">
                        <div className="h-1 bg-white/[0.06] rounded-full overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-sky-600 to-sky-400 rounded-full" style={{ width: `${progress}%` }} />
                        </div>
                        <div className="text-[10px] text-white/20 mt-1">다음 티어까지 {(nextTier - me.total_points).toLocaleString()}pt</div>
                      </div>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-black text-yellow-400">{me.total_points.toLocaleString()}</div>
                    <div className="text-[10px] text-white/20">pt</div>
                  </div>
                </div>

                {/* 스탯 */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { label: "총 배틀", value: me.total_battles, color: "" },
                    { label: "승", value: me.win_count, color: "text-sky-400" },
                    { label: "패", value: me.loss_count, color: "text-red-400" },
                    { label: "승률", value: `${winRate}%`, color: "text-yellow-400" },
                  ].map((s) => (
                    <div key={s.label} className="bg-white/[0.03] border border-white/[0.07] rounded-xl p-3 text-center">
                      <div className={`text-xl font-black ${s.color || "text-white"}`}>{s.value}</div>
                      <div className="text-[10px] text-white/30 mt-1">{s.label}</div>
                    </div>
                  ))}
                </div>

                {/* 배지 */}
                {badges.length > 0 && (
                  <div className="bg-white/[0.03] border border-white/[0.07] rounded-2xl p-4">
                    <div className="text-xs font-bold text-white/40 uppercase tracking-widest mb-3">획득 배지</div>
                    <div className="flex flex-wrap gap-2">
                      {badges.map((icon, j) => (
                        <img key={j} src={icon} alt="" className="w-10 h-10 object-contain" />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })()
        ) : list.length === 0 ? (
          <div className="text-center text-white/20 py-20">
            <div className="flex justify-center mb-3">
              <svg width="40" height="40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.2} className="text-white/20">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <p className="text-sm">아직 데이터가 없습니다.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {list.map((entry, i) => (
              <div key={i} className={`flex items-center gap-4 px-4 py-3.5 rounded-xl border transition-colors ${
                i === 0 ? "bg-yellow-500/[0.06] border-yellow-500/25" :
                i === 1 ? "bg-white/[0.04] border-white/[0.1]" :
                i === 2 ? "bg-orange-500/[0.05] border-orange-500/20" :
                "bg-white/[0.02] border-white/[0.06] hover:bg-white/[0.04]"
              }`}>
                <div className="w-8 flex justify-center shrink-0">
                  {i === 0 ? (
                    <div className="w-7 h-7 rounded-full bg-yellow-500/20 border border-yellow-500/40 flex items-center justify-center">
                      <span className="text-xs font-black text-yellow-400">1</span>
                    </div>
                  ) : i === 1 ? (
                    <div className="w-7 h-7 rounded-full bg-zinc-400/15 border border-zinc-400/30 flex items-center justify-center">
                      <span className="text-xs font-black text-zinc-400">2</span>
                    </div>
                  ) : i === 2 ? (
                    <div className="w-7 h-7 rounded-full bg-orange-700/20 border border-orange-700/30 flex items-center justify-center">
                      <span className="text-xs font-black text-orange-600">3</span>
                    </div>
                  ) : (
                    <span className="text-sm text-white/30 font-semibold">{i + 1}</span>
                  )}
                </div>
                {entry.avatar_url ? (
                  <img src={entry.avatar_url} alt="" className="w-11 h-11 rounded-full shrink-0 object-cover ring-1 ring-white/10" />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-white/[0.08] flex items-center justify-center text-sm font-bold shrink-0">
                    {entry.username?.[0]?.toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 w-20 sm:w-28 shrink-0">
                  <div className="font-semibold text-white text-sm truncate">{entry.username}</div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className={`text-[9px] font-semibold px-1.5 py-0.5 rounded border ${(TIER_STYLE[entry.rank_tier] ?? TIER_STYLE.Bronze).cls}`}>
                      {entry.rank_tier}
                    </span>
                    <span className="text-xs text-white/30">{entry.win_count}승 {entry.loss_count}패</span>
                  </div>
                </div>
                <div className="hidden sm:flex flex-1 items-center gap-1 px-2">
                  {entry.badge_icons && entry.badge_icons.split(",").slice(0, 6).map((icon, j) => (
                    <img key={j} src={icon} alt="" className="w-8 h-8 object-contain" />
                  ))}
                </div>
                <div className="text-right shrink-0">
                  <div className="font-black text-yellow-400 text-sm">{entry.total_points.toLocaleString()}</div>
                  <div className="text-[10px] text-white/20 mt-0.5">pt</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
