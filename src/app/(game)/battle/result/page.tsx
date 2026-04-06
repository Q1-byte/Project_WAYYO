"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

interface JudgeResult {
  judgeReport: string;
  winner: string;
  userScore: number;
  aiScore: number;
}

const IcoWin = () => (
  <svg width="56" height="56" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.3} className="text-yellow-400">
    <path strokeLinecap="round" strokeLinejoin="round" d="M8 21h8m-4-4v4M5 3h14M5 3a7 7 0 007 7 7 7 0 007-7M5 3H3a2 2 0 000 4c0 2.21 1.79 4 4 4M19 3h2a2 2 0 010 4c0 2.21-1.79 4-4 4" />
  </svg>
);

const IcoDraw = () => (
  <svg width="56" height="56" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.3} className="text-white/50">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 6l9-3 9 3M3 6v14l9 3 9-3V6M3 6l9 3 9-3M12 9v12" />
  </svg>
);

const IcoLose = () => (
  <svg width="56" height="56" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.3} className="text-red-400">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const REPORT_REASONS = [
  { value: "ai_quality", label: "AI 응답 품질 문제" },
  { value: "bug",        label: "버그 / 오류" },
  { value: "offensive",  label: "부적절한 내용" },
  { value: "other",      label: "기타" },
] as const;

export default function BattleResultPage() {
  const router = useRouter();
  const { update } = useSession();
  const [judgeResult, setJudgeResult] = useState<JudgeResult | null>(null);
  const [pointsEarned, setPointsEarned] = useState(0);
  const [battleId, setBattleId] = useState<string | null>(null);
  const [winStreak, setWinStreak] = useState(0);
  const didLoad = useRef(false);

  // 신고 모달
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<string>("ai_quality");
  const [reportDesc, setReportDesc] = useState("");
  const [reportLoading, setReportLoading] = useState(false);
  const [reportDone, setReportDone] = useState(false);

  useEffect(() => {
    if (didLoad.current) return;
    didLoad.current = true;
    const result = sessionStorage.getItem("judgeResult");
    const points = sessionStorage.getItem("pointsEarned");
    const bid = sessionStorage.getItem("battleId");
    sessionStorage.removeItem("judgeResult");
    sessionStorage.removeItem("pointsEarned");
    sessionStorage.removeItem("battleId");
    if (!result || result === "undefined") { router.replace("/battle/setup"); return; }
    const parsed = JSON.parse(result);
    if (!parsed) { router.replace("/battle/setup"); return; }
    setJudgeResult(parsed);
    setPointsEarned(Number(points ?? 0));
    if (bid) setBattleId(bid);
    const ws = sessionStorage.getItem("winStreak");
    sessionStorage.removeItem("winStreak");
    setWinStreak(Number(ws ?? 0));
    update(); // 세션 갱신 → Navbar 포인트 즉시 반영 (play 페이지 이탈 후 안전하게 호출)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submitReport = async () => {
    if (!reportDesc.trim()) return;
    setReportLoading(true);
    await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: reportReason, description: reportDesc, battle_id: battleId }),
    });
    setReportLoading(false);
    setReportDone(true);
  };

  if (!judgeResult) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex items-center gap-3 text-white/40">
          <span className="w-4 h-4 border-2 border-white/20 border-t-white/60 rounded-full animate-spin" />
          판정 중...
        </div>
      </div>
    );
  }

  const isWin = judgeResult.winner === "사용자" || judgeResult.winner === "user";
  const isDraw = judgeResult.winner === "무승부" || judgeResult.winner === "draw";

  return (
    <div className="min-h-screen px-4 py-10">
      {/* 신고 모달 */}
      {reportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setReportOpen(false)} />
          <div className="relative bg-zinc-900 border border-zinc-800 rounded-2xl p-6 w-full max-w-md shadow-2xl">
            {reportDone ? (
              <div className="flex flex-col items-center gap-3 py-4 text-center">
                <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                  <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} className="text-emerald-400">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <p className="text-sm font-semibold text-zinc-200">신고가 접수되었습니다</p>
                <p className="text-xs text-zinc-500">검토 후 조치하겠습니다. 감사합니다.</p>
                <button onClick={() => { setReportOpen(false); setReportDone(false); setReportDesc(""); }} className="mt-2 px-5 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-sm text-zinc-300 transition-colors">닫기</button>
              </div>
            ) : (
              <>
                <h3 className="text-base font-semibold text-zinc-100 mb-1">신고하기</h3>
                <p className="text-xs text-zinc-500 mb-5">AI 응답 품질 문제나 버그를 신고할 수 있습니다.</p>
                <div className="space-y-4">
                  <div>
                    <label className="text-[11px] text-zinc-500 font-medium uppercase tracking-wider block mb-2">신고 유형</label>
                    <div className="grid grid-cols-2 gap-2">
                      {REPORT_REASONS.map((r) => (
                        <button
                          key={r.value}
                          onClick={() => setReportReason(r.value)}
                          className={`px-3 py-2 rounded-lg text-sm text-left transition-colors border ${
                            reportReason === r.value
                              ? "bg-sky-500/10 border-sky-500/30 text-sky-300"
                              : "bg-zinc-800/60 border-zinc-700/60 text-zinc-400 hover:border-zinc-600"
                          }`}
                        >
                          {r.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-[11px] text-zinc-500 font-medium uppercase tracking-wider block mb-2">상세 내용 <span className="text-red-400">*</span></label>
                    <textarea
                      value={reportDesc}
                      onChange={(e) => setReportDesc(e.target.value)}
                      placeholder="어떤 문제가 있었는지 자세히 알려주세요."
                      rows={4}
                      className="w-full bg-zinc-800/60 border border-zinc-700/60 rounded-lg px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 outline-none focus:border-zinc-500 transition-colors resize-none"
                    />
                  </div>
                  {reportReason === "ai_quality" && !battleId && (
                    <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs">
                      <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} className="shrink-0">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                      </svg>
                      AI 응답 품질 신고는 배틀 직후에만 가능합니다. 다른 유형을 선택하거나 다음 배틀 후 신고해주세요.
                    </div>
                  )}
                </div>
                <div className="flex gap-3 mt-5">
                  <button onClick={() => setReportOpen(false)} className="flex-1 py-2.5 text-sm text-zinc-400 hover:text-zinc-200 transition-colors">취소</button>
                  <button
                    onClick={submitReport}
                    disabled={!reportDesc.trim() || reportLoading || (reportReason === "ai_quality" && !battleId)}
                    className="flex-1 py-2.5 bg-sky-600 hover:bg-sky-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors"
                  >
                    {reportLoading ? "제출 중..." : "신고 제출"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <div className="max-w-2xl mx-auto space-y-5">

        {/* 연승 배너 */}
        {winStreak >= 5 && (
          <div className="rounded-2xl p-5 bg-gradient-to-br from-violet-500/10 to-fuchsia-500/10 border border-violet-500/30">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-xl bg-violet-500/20 border border-violet-500/30 flex items-center justify-center shrink-0">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-violet-300">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.745 3.745 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.745 3.745 0 013.296-1.043A3.745 3.745 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.745 3.745 0 013.296 1.043 3.745 3.745 0 011.043 3.296A3.745 3.745 0 0121 12z" />
                </svg>
              </div>
              <div>
                <p className="text-sm font-black text-violet-300 tracking-wide">{winStreak}연승 — 전장의 지배자</p>
                <p className="text-xs text-violet-400/50 mt-0.5">새로운 상대에게 도전할 때가 왔다</p>
              </div>
            </div>
            <button
              onClick={() => router.push("/battle/setup")}
              className="w-full py-2.5 bg-violet-500/20 hover:bg-violet-500/30 border border-violet-500/30 text-violet-300 text-sm font-bold rounded-xl transition-colors"
            >
              캐릭터 언락 도전하기
            </button>
          </div>
        )}

        {winStreak >= 3 && winStreak < 5 && (
          <div className="rounded-2xl px-5 py-4 bg-amber-500/10 border border-amber-500/30 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center shrink-0">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-amber-400">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-black text-amber-400">{winStreak}연승 달성</p>
              <p className="text-xs text-amber-400/50 mt-0.5">이 기세라면 더 강한 상대도 이길 수 있어</p>
            </div>
          </div>
        )}

        {/* Result banner */}
        <div className={`rounded-2xl p-8 text-center border ${
          isWin
            ? "bg-blue-500/[0.07] border-blue-500/25"
            : isDraw
            ? "bg-white/[0.04] border-white/[0.08]"
            : "bg-red-500/[0.07] border-red-500/25"
        }`}>
          <div className="flex justify-center mb-4">
            {isWin ? <IcoWin /> : isDraw ? <IcoDraw /> : <IcoLose />}
          </div>
          <h1 className={`text-4xl font-black tracking-tight mb-2 ${
            isWin ? "text-blue-300" : isDraw ? "text-white/80" : "text-red-400"
          }`}>
            {isWin ? "승리" : isDraw ? "무승부" : "패배"}
          </h1>
          <div className="flex items-center justify-center gap-4 mb-5 text-white/50 text-sm">
            <span>나 <strong className="text-white text-lg">{judgeResult.userScore}</strong>점</span>
            <span className="text-white/20">vs</span>
            <span>AI <strong className="text-white text-lg">{judgeResult.aiScore}</strong>점</span>
          </div>
          <div className="inline-flex items-center gap-1.5 bg-yellow-500/20 border border-yellow-500/30 text-yellow-400 font-black text-lg px-5 py-2 rounded-full">
            +{pointsEarned} pt
          </div>
        </div>

        {/* Judge report */}
        <div className="bg-white/[0.03] border border-white/[0.07] rounded-2xl p-6">
          <h2 className="flex items-center gap-2 text-sm font-bold text-white/70 uppercase tracking-widest mb-4">
            <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
            </svg>
            판정 보고서
          </h2>
          <div className="text-sm text-white/60 whitespace-pre-wrap leading-relaxed max-h-80 overflow-y-auto">
            {judgeResult.judgeReport}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={() => router.push("/battle/setup")}
            className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl transition-all active:scale-[0.98] shadow-[0_0_20px_rgba(220,38,38,0.2)]"
          >
            <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            다시 배틀
          </button>
          <button
            onClick={() => router.push("/profile")}
            className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 bg-white/[0.05] hover:bg-white/[0.08] border border-white/[0.08] text-white font-bold rounded-xl transition-all active:scale-[0.98]"
          >
            <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z" />
            </svg>
            내 전적
          </button>
        </div>

        {/* 신고 링크 */}
        <div className="flex justify-center">
          <button
            onClick={() => setReportOpen(true)}
            className="inline-flex items-center gap-1.5 text-xs text-zinc-600 hover:text-zinc-400 transition-colors"
          >
            <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6H11l-1-1H5a2 2 0 00-2 2zm9-13.5V9" />
            </svg>
            AI 응답 품질 신고 / 버그 신고
          </button>
        </div>
      </div>
    </div>
  );
}
