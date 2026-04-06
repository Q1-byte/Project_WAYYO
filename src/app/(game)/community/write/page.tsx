"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";

const CATEGORIES = [
  { value: "free",         label: "자유게시판" },
  { value: "battle_share", label: "배틀 공유" },
  { value: "tips",         label: "공략 / 팁" },
  { value: "notice",       label: "공지" },
] as const;

function WriteForm() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const searchParams = useSearchParams();
  const user = session?.user as { role?: string } | undefined;

  const [category, setCategory] = useState(searchParams.get("category") ?? "free");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
  }, [status, router]);

  const availableCategories = CATEGORIES.filter(
    c => c.value !== "notice" || user?.role === "admin"
  );

  const handleSubmit = async () => {
    if (!title.trim() || !content.trim()) { setError("제목과 내용을 입력해주세요."); return; }
    setSubmitting(true);
    setError("");
    const res = await fetch("/api/community", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category, title, content }),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error ?? "오류가 발생했습니다."); setSubmitting(false); return; }
    router.replace(`/community/${data.id}`);
  };

  return (
    <div className="min-h-screen px-4 py-10">
      <div className="max-w-2xl mx-auto">

        {/* 헤더 */}
        <div className="flex items-center gap-3 mb-8">
          <button onClick={() => router.back()} className="text-white/30 hover:text-white transition-colors">
            <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h1 className="text-xl font-black text-white">글쓰기</h1>
        </div>

        <div className="space-y-4">
          {/* 카테고리 */}
          <div className="flex gap-2 flex-wrap">
            {availableCategories.map(c => (
              <button
                key={c.value}
                onClick={() => setCategory(c.value)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-all ${
                  category === c.value
                    ? "bg-sky-500/15 border-sky-500/40 text-sky-300"
                    : "bg-white/[0.03] border-white/[0.07] text-white/30 hover:text-white/60"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          {/* 제목 */}
          <input
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="제목을 입력하세요"
            maxLength={100}
            className="w-full bg-white/[0.04] border border-white/[0.08] focus:border-sky-500/40 rounded-xl px-4 py-3.5 text-white placeholder-white/20 focus:outline-none transition-colors text-base font-medium"
          />

          {/* 내용 */}
          <textarea
            value={content}
            onChange={e => setContent(e.target.value)}
            placeholder={
              category === "tips" ? "캐릭터별 공략, 판정 패턴, 유용한 전략을 공유해주세요." :
              category === "battle_share" ? "배틀 결과와 소감을 자유롭게 적어주세요." :
              "내용을 입력하세요."
            }
            rows={14}
            className="w-full bg-white/[0.04] border border-white/[0.08] focus:border-sky-500/40 rounded-xl px-4 py-3.5 text-white placeholder-white/20 focus:outline-none transition-colors text-sm leading-relaxed resize-none"
          />

          {error && <p className="text-red-400 text-sm">{error}</p>}

          <div className="flex gap-3">
            <button
              onClick={() => router.back()}
              className="flex-1 py-3.5 bg-white/[0.04] hover:bg-white/[0.07] border border-white/[0.08] text-white/50 font-bold rounded-xl transition-all"
            >
              취소
            </button>
            <button
              onClick={handleSubmit}
              disabled={!title.trim() || !content.trim() || submitting}
              className="flex-1 py-3.5 bg-sky-500 hover:bg-sky-400 disabled:bg-white/[0.06] disabled:text-white/20 disabled:cursor-not-allowed text-white font-black rounded-xl transition-all active:scale-[0.99]"
            >
              {submitting ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  등록 중...
                </span>
              ) : "등록하기"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function WritePage() {
  return (
    <Suspense>
      <WriteForm />
    </Suspense>
  );
}
