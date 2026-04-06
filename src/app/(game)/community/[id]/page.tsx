"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";

const CATEGORY_LABEL: Record<string, string> = {
  free: "자유게시판",
  battle_share: "배틀 공유",
  tips: "공략 / 팁",
  notice: "공지",
};

interface Post {
  id: string;
  category: string;
  title: string;
  content: string;
  view_count: number;
  is_pinned: boolean;
  battle_id: string | null;
  created_at: string;
  username: string;
  avatar_url: string | null;
  user_id: string;
  user_role: string;
}

export default function PostDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const { data: session } = useSession();
  const user = session?.user as { id?: string; role?: string } | undefined;

  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pinning, setPinning] = useState(false);
  const [postId, setPostId] = useState<string>("");

  useEffect(() => {
    params.then(({ id }) => {
      setPostId(id);
      fetch(`/api/community/${id}`)
        .then(r => r.json())
        .then(d => setPost(d))
        .finally(() => setLoading(false));
    });
  }, [params]);

  const handleDelete = async () => {
    setDeleting(true);
    await fetch(`/api/community/${postId}`, { method: "DELETE" });
    router.replace("/community");
  };

  const canDelete = user && (user.id === post?.user_id || user.role === "admin");
  const isAdmin = user?.role === "admin";

  const handleTogglePin = async () => {
    if (!post) return;
    setPinning(true);
    const res = await fetch(`/api/community/${postId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_pinned: !post.is_pinned }),
    });
    if (res.ok) setPost(p => p ? { ...p, is_pinned: !p.is_pinned } : p);
    setPinning(false);
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <span className="w-5 h-5 border-2 border-white/20 border-t-white/60 rounded-full animate-spin" />
    </div>
  );

  if (!post) return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-3 text-white/30">
      <p>게시글을 찾을 수 없습니다.</p>
      <Link href="/community" className="text-sky-400 text-sm hover:underline">목록으로</Link>
    </div>
  );

  return (
    <div className="min-h-screen px-4 py-10">
      {/* 삭제 확인 모달 */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setConfirmDelete(false)} />
          <div className="relative bg-zinc-900 border border-zinc-800 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <h3 className="text-sm font-semibold text-zinc-100 mb-1">게시글 삭제</h3>
            <p className="text-xs text-zinc-400 mb-5">삭제한 게시글은 복구할 수 없습니다.</p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setConfirmDelete(false)} className="px-4 py-2 text-sm text-zinc-400 hover:text-zinc-200 transition-colors">취소</button>
              <button onClick={handleDelete} disabled={deleting} className="px-4 py-2 text-sm font-medium rounded-lg bg-red-600 hover:bg-red-500 text-white transition-colors disabled:opacity-40">
                {deleting ? "삭제 중..." : "삭제"}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-2xl mx-auto">
        {/* 뒤로가기 */}
        <Link href="/community" className="inline-flex items-center gap-1.5 text-white/30 hover:text-white/60 text-sm mb-6 transition-colors">
          <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          {CATEGORY_LABEL[post.category] ?? "커뮤니티"}
        </Link>

        {/* 포스트 헤더 */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-[11px] font-semibold text-sky-400 bg-sky-500/10 border border-sky-500/20 px-2 py-0.5 rounded-md">
              {CATEGORY_LABEL[post.category]}
            </span>
            {post.is_pinned && (
              <span className="text-[11px] font-semibold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-md">
                공지
              </span>
            )}
          </div>
          <h1 className="text-xl font-black text-white leading-snug mb-4">{post.title}</h1>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              {post.avatar_url ? (
                <img src={post.avatar_url} alt="" className="w-7 h-7 rounded-full object-cover" />
              ) : (
                <div className="w-7 h-7 rounded-full bg-sky-500/20 border border-sky-500/30 flex items-center justify-center text-xs font-bold text-sky-400">
                  {post.username?.[0]?.toUpperCase()}
                </div>
              )}
              <span className={`text-sm font-medium ${post.user_role === "admin" ? "text-amber-400/90" : "text-white/60"}`}>
                {post.username}
              </span>
              {post.user_role === "admin" && (
                <span className="text-[10px] font-bold text-amber-400 bg-amber-400/10 border border-amber-400/20 px-1.5 py-0.5 rounded-md leading-none">
                  운영자
                </span>
              )}
              <span className="text-white/20 text-xs">·</span>
              <span className="text-xs text-white/25">{post.created_at}</span>
              <span className="text-white/20 text-xs">·</span>
              <span className="flex items-center gap-1 text-xs text-white/20">
                <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                {post.view_count}
              </span>
            </div>
            <div className="flex items-center gap-3">
              {isAdmin && (
                <button
                  onClick={handleTogglePin}
                  disabled={pinning}
                  title={post.is_pinned ? "고정 해제" : "상단 고정"}
                  className={`flex items-center gap-1.5 text-xs transition-colors disabled:opacity-40 ${
                    post.is_pinned
                      ? "text-amber-400 hover:text-amber-300"
                      : "text-white/20 hover:text-amber-400"
                  }`}
                >
                  <svg width="12" height="12" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z" />
                  </svg>
                  {post.is_pinned ? "고정됨" : "고정"}
                </button>
              )}
              {canDelete && (
                <button onClick={() => setConfirmDelete(true)} className="text-xs text-white/20 hover:text-red-400 transition-colors">
                  삭제
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 구분선 */}
        <div className="border-t border-white/[0.06] mb-6" />

        {/* 본문 */}
        <div className="text-white/70 text-sm leading-relaxed whitespace-pre-wrap min-h-[200px]">
          {post.content}
        </div>

        {/* 배틀 공유 - 배틀 ID 있을 때 */}
        {post.battle_id && (
          <div className="mt-8 p-4 bg-white/[0.03] border border-white/[0.07] rounded-xl flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-sky-500/10 border border-sky-500/20 flex items-center justify-center">
              <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} className="text-sky-400">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <div>
              <p className="text-xs text-white/40 font-medium">연결된 배틀</p>
              <code className="text-xs text-sky-400 font-mono">{post.battle_id.slice(0, 16)}…</code>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
