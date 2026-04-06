"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";

const CATEGORIES = [
  { value: "all",          label: "전체",        color: "text-white",       bg: "bg-white/10 border-white/20" },
  { value: "free",         label: "자유게시판",  color: "text-sky-400",     bg: "bg-sky-500/10 border-sky-500/20" },
  { value: "battle_share", label: "배틀 공유",   color: "text-violet-400",  bg: "bg-violet-500/10 border-violet-500/20" },
  { value: "tips",         label: "공략 / 팁",   color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/20" },
  { value: "notice",       label: "공지",        color: "text-amber-400",   bg: "bg-amber-500/10 border-amber-500/20" },
] as const;

interface Post {
  id: string;
  category: string;
  title: string;
  view_count: number;
  is_pinned: boolean;
  created_at: string;
  username: string;
  avatar_url: string | null;
  battle_id: string | null;
  user_role: string;
}

function UserAvatar({ username, avatarUrl }: { username: string; avatarUrl: string | null }) {
  if (avatarUrl) return <img src={avatarUrl} alt="" className="w-6 h-6 rounded-full object-cover" />;
  return (
    <div className="w-6 h-6 rounded-full bg-sky-500/20 border border-sky-500/30 flex items-center justify-center text-[10px] font-bold text-sky-400">
      {username?.[0]?.toUpperCase()}
    </div>
  );
}

export default function CommunityPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const user = session?.user as { role?: string } | undefined;

  const [category, setCategory] = useState<string>("all");
  const [posts, setPosts] = useState<Post[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    fetch(`/api/community?category=${category}&page=${page}`)
      .then(r => r.json())
      .then(d => { setPosts(d.posts ?? []); setTotal(d.total ?? 0); })
      .finally(() => setLoading(false));
  }, [category, page]);

  useEffect(() => { load(); }, [load]);

  const totalPages = Math.ceil(total / 20);
  const cat = CATEGORIES.find(c => c.value === category)!;
  const canWrite = category !== "notice" || user?.role === "admin";

  return (
    <div className="min-h-screen px-4 py-10">
      <div className="max-w-3xl mx-auto">

        {/* 헤더 */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-black text-white tracking-tight">커뮤니티</h1>
            <p className="text-white/30 text-sm mt-1">전략을 공유하고 배틀 결과를 자랑해보세요</p>
          </div>
          {canWrite && (
            <button
              onClick={() => router.push(`/community/write?category=${category}`)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-sky-500 hover:bg-sky-400 text-white text-sm font-bold rounded-xl transition-all active:scale-[0.98]"
            >
              <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              글쓰기
            </button>
          )}
        </div>

        {/* 카테고리 탭 */}
        <div className="flex gap-1.5 mb-6 flex-wrap">
          {CATEGORIES.map(c => (
            <button
              key={c.value}
              onClick={() => { setCategory(c.value); setPage(1); }}
              className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-all ${
                category === c.value
                  ? `${c.bg} ${c.color} border-current`
                  : "bg-white/[0.03] border-white/[0.07] text-white/40 hover:text-white/70"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* 게시글 목록 */}
        <div className="space-y-1">
          {loading ? (
            Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-16 bg-white/[0.02] rounded-xl animate-pulse" />
            ))
          ) : posts.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-24 text-white/20">
              <svg width="40" height="40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
              </svg>
              <p className="text-sm">아직 게시글이 없습니다</p>
              {canWrite && (
                <button
                  onClick={() => router.push(`/community/write?category=${category}`)}
                  className="text-sky-400 text-xs hover:underline"
                >
                  첫 글을 작성해보세요 →
                </button>
              )}
            </div>
          ) : posts.map((post) => {
            const isAdmin = post.user_role === "admin";
            return (
              <Link
                key={post.id}
                href={`/community/${post.id}`}
                className={`flex items-center gap-4 px-4 py-3.5 rounded-xl transition-colors group relative ${
                  isAdmin
                    ? "bg-amber-500/[0.04] hover:bg-amber-500/[0.07] border border-amber-500/[0.10]"
                    : "hover:bg-white/[0.04]"
                }`}
              >
                {isAdmin && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-[60%] bg-amber-400/60 rounded-r-full" />
                )}
                {post.is_pinned && (
                  <svg width="13" height="13" fill="currentColor" viewBox="0 0 24 24" className="text-amber-400 shrink-0">
                    <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z" />
                  </svg>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white/90 group-hover:text-white truncate transition-colors">
                    {post.title}
                  </p>
                  <div className="flex items-center gap-3 mt-1">
                    <div className="flex items-center gap-1.5">
                      <UserAvatar username={post.username} avatarUrl={post.avatar_url} />
                      <span className={`text-xs font-medium ${isAdmin ? "text-amber-400/80" : "text-white/30"}`}>
                        {post.username}
                      </span>
                      {isAdmin && (
                        <span className="text-[10px] font-bold text-amber-400 bg-amber-400/10 border border-amber-400/20 px-1.5 py-0.5 rounded-md leading-none">
                          운영자
                        </span>
                      )}
                    </div>
                    <span className="text-white/15 text-xs">·</span>
                    <span className="text-xs text-white/20">{post.created_at}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-white/20 text-xs shrink-0">
                  <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                  {post.view_count}
                </div>
              </Link>
            );
          })}
        </div>

        {/* 페이지네이션 */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-1.5 mt-8">
            <button
              disabled={page <= 1}
              onClick={() => setPage(p => p - 1)}
              className="w-9 h-9 rounded-lg bg-white/[0.04] border border-white/[0.07] text-white/40 hover:text-white hover:border-white/20 disabled:opacity-30 disabled:cursor-not-allowed transition-all flex items-center justify-center"
            >
              <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
              <button
                key={p}
                onClick={() => setPage(p)}
                className={`w-9 h-9 rounded-lg text-sm font-semibold transition-all ${
                  p === page
                    ? "bg-sky-500 text-white"
                    : "bg-white/[0.04] border border-white/[0.07] text-white/40 hover:text-white hover:border-white/20"
                }`}
              >
                {p}
              </button>
            ))}
            <button
              disabled={page >= totalPages}
              onClick={() => setPage(p => p + 1)}
              className="w-9 h-9 rounded-lg bg-white/[0.04] border border-white/[0.07] text-white/40 hover:text-white hover:border-white/20 disabled:opacity-30 disabled:cursor-not-allowed transition-all flex items-center justify-center"
            >
              <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
