"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface UserProfile {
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
  created_at: string;
}

interface Badge {
  badge_key: string;
  name: string;
  description: string;
  icon_url: string;
  is_unlocked: number;
}

interface BattleHistory {
  topic: string;
  winner: string;
  user_score: number;
  ai_score: number;
  points_earned: number;
  ai_character: string;
  rounds_total: number;
  created_at: string;
}

const TIER_STYLE: Record<string, string> = {
  Bronze:   "text-amber-700 bg-amber-700/15 border-amber-700/30",
  Silver:   "text-zinc-400 bg-zinc-400/15 border-zinc-400/30",
  Gold:     "text-yellow-400 bg-yellow-400/15 border-yellow-400/30",
  Platinum: "text-teal-400 bg-teal-400/15 border-teal-400/30",
  Diamond:  "text-sky-400 bg-sky-400/15 border-sky-400/30",
};

const TIER_NEXT: Record<string, number> = {
  Bronze: 500, Silver: 1500, Gold: 4000, Platinum: 10000, Diamond: Infinity,
};

const BADGE_ICON: Record<string, string> = {
  win_streak_3: "/badge/win_streak_3_5.png",
};

const CHAR_NAME: Record<string, string> = {
  maenggeumyeon: "맹금연", chadongwi: "차동휘", seojian: "서지안",
  dogyeongja: "도경자", yunjz: "윤제트",
  // 구버전 호환
  descartes: "데카르트", socrates: "소크라테스", nietzsche: "니체",
  sunzi: "손자", machiavelli: "마키아벨리", wittgenstein: "비트겐슈타인",
};

export default function ProfilePage() {
  const { status } = useSession();
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [battles, setBattles] = useState<BattleHistory[]>([]);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [loading, setLoading] = useState(true);
  const [battlePage, setBattlePage] = useState(1);
  const [totalBattles, setTotalBattles] = useState(0);
  const [battleLoading, setBattleLoading] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") { router.replace("/login"); return; }
    if (status !== "authenticated") return;
    fetch("/api/profile").then(r => r.json()).then(d => {
      setUser(d.user);
      setBattles(d.battles ?? []);
      setBadges(d.badges ?? []);
      setTotalBattles(d.totalBattles ?? 0);
    }).finally(() => setLoading(false));
  }, [status, router]);

  const loadBattlePage = (page: number) => {
    setBattleLoading(true);
    fetch(`/api/profile?page=${page}`).then(r => r.json()).then(d => {
      setBattles(d.battles ?? []);
      setBattlePage(page);
    }).finally(() => setBattleLoading(false));
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <span className="w-5 h-5 border-2 border-white/20 border-t-white/60 rounded-full animate-spin" />
      </div>
    );
  }

  const winRate = user.total_battles > 0 ? Math.round((user.win_count / user.total_battles) * 100) : 0;
  const nextTier = TIER_NEXT[user.rank_tier] ?? Infinity;
  const progress = nextTier === Infinity ? 100 : Math.min(100, Math.round((user.total_points / nextTier) * 100));

  return (
    <div className="min-h-screen px-4 py-10">
      <div className="max-w-2xl mx-auto space-y-4">

        {/* Header */}
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-3xl font-black tracking-tight">프로필</h1>
          <button
            onClick={() => router.push("/settings")}
            className="flex items-center gap-1.5 text-xs text-white/40 hover:text-white/70 transition-colors py-1.5 px-3 rounded-lg hover:bg-white/[0.05]"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            설정
          </button>
        </div>

        {/* User card */}
        <div className="bg-white/[0.04] border border-white/[0.08] rounded-2xl p-5 flex items-center gap-4">
          {user.avatar_url ? (
            <img src={user.avatar_url} alt="" className="w-20 h-20 rounded-full shrink-0 object-cover ring-2 ring-white/10" />
          ) : (
            <div className="w-20 h-20 rounded-full bg-white/[0.08] flex items-center justify-center text-3xl font-black shrink-0">
              {user.username?.[0]?.toUpperCase()}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="font-black text-white text-lg truncate">{user.username}</div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className={`text-xs font-semibold px-2 py-0.5 rounded border ${TIER_STYLE[user.rank_tier] ?? TIER_STYLE.Bronze}`}>{user.rank_tier}</span>
              <span className="text-xs text-yellow-400 bg-yellow-400/10 border border-yellow-400/20 px-2 py-0.5 rounded-full font-bold">
                {user.total_points.toLocaleString()} pt
              </span>
            </div>
            {nextTier !== Infinity && (
              <div className="mt-2.5">
                <div className="h-1 bg-white/[0.06] rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-red-600 to-orange-500 rounded-full transition-all" style={{ width: `${progress}%` }} />
                </div>
                <div className="text-[10px] text-white/20 mt-1">다음 티어까지 {(nextTier - user.total_points).toLocaleString()}pt</div>
              </div>
            )}
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { label: "총 배틀", value: user.total_battles, color: "" },
            { label: "승", value: user.win_count, color: "text-blue-400" },
            { label: "패", value: user.loss_count, color: "text-red-400" },
            { label: "승률", value: `${winRate}%`, color: "text-yellow-400" },
          ].map((s) => (
            <div key={s.label} className="bg-white/[0.03] border border-white/[0.07] rounded-xl p-3 text-center">
              <div className={`text-xl font-black ${s.color || "text-white"}`}>{s.value}</div>
              <div className="text-[10px] text-white/30 mt-1">{s.label}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="bg-white/[0.03] border border-white/[0.07] rounded-xl p-3 text-center">
            <div className="text-xl font-black text-orange-400">{user.win_streak}</div>
            <div className="text-[10px] text-white/30 mt-1">현재 연승</div>
          </div>
          <div className="bg-white/[0.03] border border-white/[0.07] rounded-xl p-3 text-center">
            <div className="text-xl font-black text-purple-400">{user.max_win_streak}</div>
            <div className="text-[10px] text-white/30 mt-1">최고 연승</div>
          </div>
        </div>

        {/* Badges */}
        {badges.length > 0 && (
          <div>
            <h2 className="text-xs font-bold text-white/40 uppercase tracking-widest mb-3">
              배지 {badges.filter(b => b.is_unlocked).length}/{badges.length}
            </h2>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {badges.map((badge) => (
                <div
                  key={badge.badge_key}
                  title={`${badge.name} — ${badge.description}`}
                  className={`relative flex flex-col items-center gap-1 p-2 rounded-xl border transition-all ${
                    badge.is_unlocked
                      ? "bg-white/[0.05] border-white/[0.12]"
                      : "bg-white/[0.02] border-white/[0.04] opacity-35"
                  }`}
                >
                  <img
                    src={badge.icon_url || BADGE_ICON[badge.badge_key] || `/badge/${badge.badge_key}.png`}
                    alt={badge.name}
                    className={`w-10 h-10 object-contain ${!badge.is_unlocked ? "grayscale" : ""}`}
                  />
                  <span className="text-[9px] text-white/50 text-center leading-tight line-clamp-2">{badge.name}</span>
                  {!!badge.is_unlocked && (
                    <span className="absolute -top-1 -right-1 w-3 h-3 bg-blue-500 rounded-full border border-black" />
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent battles */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-bold text-white/40 uppercase tracking-widest">
              최근 배틀
              {totalBattles > 0 && <span className="ml-2 text-white/20 font-normal normal-case">({totalBattles}전)</span>}
            </h2>
          </div>
          {battleLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }, (_, i) => (
                <div key={i} className="h-14 bg-white/[0.03] border border-white/[0.06] rounded-xl animate-pulse" />
              ))}
            </div>
          ) : battles.length === 0 ? (
            <div className="text-center text-white/20 py-10 text-sm">아직 배틀 기록이 없습니다.</div>
          ) : (
            <div className="space-y-2">
              {battles.map((b, i) => {
                const isWin = b.winner === "user" || b.winner === "사용자";
                const isDraw = b.winner === "무승부" || b.winner === "draw";
                return (
                  <div key={i} className="bg-white/[0.03] border border-white/[0.06] rounded-xl px-4 py-3 flex items-center gap-3 hover:bg-white/[0.05] transition-colors">
                    <span className={`text-xs font-black px-2 py-0.5 rounded-md shrink-0 ${
                      isWin ? "bg-blue-500/20 text-blue-400" : isDraw ? "bg-white/[0.08] text-white/50" : "bg-red-500/20 text-red-400"
                    }`}>
                      {isWin ? "승" : isDraw ? "무" : "패"}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-white truncate">{b.topic}</div>
                      <div className="text-[11px] text-white/30 mt-0.5">
                        vs {CHAR_NAME[b.ai_character] ?? b.ai_character} · {b.rounds_total}R · {b.user_score}점
                      </div>
                    </div>
                    <span className="text-xs font-bold text-yellow-400 shrink-0">+{b.points_earned}pt</span>
                  </div>
                );
              })}
            </div>
          )}

          {/* 페이지네이션 */}
          {totalBattles > 5 && (
            <div className="flex items-center justify-between mt-4">
              <span className="text-[11px] text-white/20 tabular-nums">
                {(battlePage - 1) * 5 + 1}–{Math.min(battlePage * 5, totalBattles)}
                <span className="mx-1 text-white/10">/</span>
                {totalBattles}전
              </span>
              <div className="flex items-center gap-1 bg-white/[0.03] border border-white/[0.07] rounded-xl p-1">
                <button
                  disabled={battlePage <= 1}
                  onClick={() => loadBattlePage(battlePage - 1)}
                  className="flex items-center justify-center w-7 h-7 rounded-lg text-white/30 hover:text-white hover:bg-white/[0.06] disabled:opacity-20 disabled:cursor-not-allowed transition-all"
                >
                  <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                  </svg>
                </button>

                {Array.from({ length: Math.ceil(totalBattles / 5) }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    onClick={() => loadBattlePage(p)}
                    className={`flex items-center justify-center w-7 h-7 rounded-lg text-xs font-semibold transition-all ${
                      p === battlePage
                        ? "bg-white/[0.1] text-white"
                        : "text-white/30 hover:text-white/60 hover:bg-white/[0.05]"
                    }`}
                  >
                    {p}
                  </button>
                ))}

                <button
                  disabled={battlePage >= Math.ceil(totalBattles / 5)}
                  onClick={() => loadBattlePage(battlePage + 1)}
                  className="flex items-center justify-center w-7 h-7 rounded-lg text-white/30 hover:text-white hover:bg-white/[0.06] disabled:opacity-20 disabled:cursor-not-allowed transition-all"
                >
                  <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-3 pt-2">
          <button onClick={() => router.push("/battle/setup")} className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl transition-all active:scale-[0.98]">
            <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            배틀 시작
          </button>
          <button onClick={() => router.push("/leaderboard")} className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 bg-white/[0.05] hover:bg-white/[0.08] border border-white/[0.08] text-white font-bold rounded-xl transition-all active:scale-[0.98]">
            <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 21h8m-4-4v4M5 3h14M5 3a7 7 0 007 7 7 7 0 007-7M5 3H3a2 2 0 000 4c0 2.21 1.79 4 4 4M19 3h2a2 2 0 010 4c0 2.21-1.79 4-4 4" />
            </svg>
            리더보드
          </button>
        </div>
      </div>
    </div>
  );
}
