"use client";

import { useEffect, useState, useCallback } from "react";

const REASON_LABEL: Record<string, string> = {
  ai_quality: "AI 응답 품질",
  bug: "버그",
  offensive: "부적절한 내용",
  other: "기타",
};

const CHARACTER_NAME: Record<string, string> = {
  maenggeumyeon: "맹금연",
  chadongwi: "차동휘",
  seojian: "서지안",
  dogyeongja: "도경자",
  yunjz: "윤제트",
};

interface Report {
  id: string;
  reporter_username: string;
  reported_battle_id: string | null;
  reason: string;
  description: string;
  status: string;
  created_at: string;
  resolved_at: string | null;
}

interface BattleLog {
  id: string;
  topic: string;
  ai_character: string;
  winner: string;
  user_score: number;
  ai_score: number;
  rounds_played: number;
  judge_report: string;
  battle_log: { role: string; content: string }[];
  ended_at: string;
  username: string;
}

const STATUS_TABS = [
  { value: "pending",   label: "대기 중",  dot: "bg-amber-400" },
  { value: "resolved",  label: "처리 완료", dot: "bg-emerald-400" },
  { value: "dismissed", label: "기각",     dot: "bg-zinc-500" },
];

function TableSkeleton() {
  return (
    <>
      {Array.from({ length: 4 }).map((_, i) => (
        <tr key={i} className="border-b border-zinc-800/40">
          {Array.from({ length: 6 }).map((__, j) => (
            <td key={j} className="px-5 py-4">
              <div className="h-4 bg-zinc-800 rounded animate-pulse" style={{ width: `${50 + Math.random() * 50}%` }} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

export default function AdminReportsPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("pending");
  const [loading, setLoading] = useState(false);

  // 처리 모달
  const [resolveTarget, setResolveTarget] = useState<Report | null>(null);
  const [resolveStatus, setResolveStatus] = useState<"resolved" | "dismissed">("resolved");
  const [resolveNote, setResolveNote] = useState("");
  const [resolving, setResolving] = useState(false);

  // 배틀 로그 모달
  const [battleLog, setBattleLog] = useState<BattleLog | null>(null);
  const [battleLogLoading, setBattleLogLoading] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    fetch(`/api/admin/reports?status=${statusFilter}&page=${page}`)
      .then((r) => r.json())
      .then((d) => {
        setReports(d.reports ?? []);
        setTotal(d.total ?? 0);
      })
      .finally(() => setLoading(false));
  }, [statusFilter, page]);

  useEffect(() => { load(); }, [load]);

  const openResolve = (report: Report, status: "resolved" | "dismissed") => {
    setResolveTarget(report);
    setResolveStatus(status);
    setResolveNote("");
  };

  const submitResolve = async () => {
    if (!resolveTarget) return;
    setResolving(true);
    await fetch(`/api/admin/reports/${resolveTarget.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: resolveStatus, resolution_note: resolveNote }),
    });
    setResolving(false);
    setResolveTarget(null);
    load();
  };

  const openBattleLog = async (battleId: string) => {
    setBattleLogLoading(true);
    setBattleLog(null);
    const res = await fetch(`/api/admin/battles/${battleId}`);
    const d = await res.json();
    setBattleLog(res.ok ? d : null);
    setBattleLogLoading(false);
  };

  const totalPages = Math.ceil(total / 20);
  const currentTab = STATUS_TABS.find((t) => t.value === statusFilter);

  return (
    <div>
      {/* 처리 모달 */}
      {resolveTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setResolveTarget(null)} />
          <div className="relative bg-zinc-900 border border-zinc-800 rounded-2xl p-6 w-full max-w-md shadow-2xl">
            <h3 className="text-base font-semibold text-zinc-100 mb-1">
              {resolveStatus === "resolved" ? "신고 처리" : "신고 기각"}
            </h3>
            <p className="text-xs text-zinc-500 mb-1">
              신고자: <span className="text-zinc-300">{resolveTarget.reporter_username}</span>
              {" · "}유형: <span className="text-zinc-300">{REASON_LABEL[resolveTarget.reason] ?? resolveTarget.reason}</span>
            </p>
            <p className="text-xs text-zinc-600 mb-5 bg-zinc-800/60 rounded-lg px-3 py-2 mt-3 leading-relaxed">
              {resolveTarget.description}
            </p>

            <div className="mb-5">
              <label className="text-[11px] text-zinc-500 font-medium uppercase tracking-wider block mb-2">처리 메모 <span className="text-zinc-600">(선택)</span></label>
              <textarea
                value={resolveNote}
                onChange={(e) => setResolveNote(e.target.value)}
                placeholder="어떤 조치를 취했는지 기록하세요..."
                rows={3}
                className="w-full bg-zinc-800/60 border border-zinc-700/60 rounded-lg px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 outline-none focus:border-zinc-500 transition-colors resize-none"
              />
            </div>

            <div className="flex gap-3 justify-end">
              <button onClick={() => setResolveTarget(null)} className="px-4 py-2 text-sm text-zinc-400 hover:text-zinc-200 transition-colors">
                취소
              </button>
              <button
                onClick={submitResolve}
                disabled={resolving}
                className={`px-5 py-2 text-sm font-medium rounded-lg text-white transition-colors disabled:opacity-40 ${
                  resolveStatus === "resolved"
                    ? "bg-emerald-600 hover:bg-emerald-500"
                    : "bg-zinc-700 hover:bg-zinc-600"
                }`}
              >
                {resolving ? "처리 중..." : resolveStatus === "resolved" ? "처리 완료" : "기각"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 배틀 로그 모달 */}
      {(battleLog !== null || battleLogLoading) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setBattleLog(null)} />
          <div className="relative bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800">
              <div>
                <h3 className="text-sm font-semibold text-zinc-100">배틀 로그</h3>
                {battleLog && (
                  <p className="text-xs text-zinc-500 mt-0.5">
                    {battleLog.username} vs {CHARACTER_NAME[battleLog.ai_character] ?? battleLog.ai_character}
                    {" · "}{battleLog.topic}
                    {" · "}{battleLog.ended_at}
                  </p>
                )}
              </div>
              <button onClick={() => setBattleLog(null)} className="text-zinc-500 hover:text-zinc-300 transition-colors">
                <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {battleLogLoading ? (
              <div className="flex items-center justify-center py-20 text-zinc-600 text-sm">
                <span className="w-4 h-4 border-2 border-zinc-700 border-t-zinc-400 rounded-full animate-spin mr-2" />
                로딩 중...
              </div>
            ) : battleLog ? (
              <>
                {/* 결과 요약 */}
                <div className="px-6 py-3 border-b border-zinc-800/60 flex items-center gap-4 text-sm">
                  <span className={`px-2.5 py-1 rounded-lg font-semibold text-xs border ${
                    battleLog.winner === "user" || battleLog.winner === "사용자"
                      ? "bg-sky-500/10 border-sky-500/20 text-sky-400"
                      : battleLog.winner === "무승부" || battleLog.winner === "draw"
                      ? "bg-zinc-700/60 border-zinc-600 text-zinc-300"
                      : "bg-red-500/10 border-red-500/20 text-red-400"
                  }`}>
                    {battleLog.winner === "user" || battleLog.winner === "사용자" ? "유저 승" :
                     battleLog.winner === "무승부" || battleLog.winner === "draw" ? "무승부" : "AI 승"}
                  </span>
                  <span className="text-zinc-500 text-xs">유저 {battleLog.user_score}점 vs AI {battleLog.ai_score}점</span>
                  <span className="text-zinc-600 text-xs">{battleLog.rounds_played}라운드</span>
                </div>

                {/* 대화 로그 */}
                <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
                  {battleLog.battle_log.map((msg, i) => (
                    <div key={i} className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                        msg.role === "user"
                          ? "bg-sky-500/20 text-sky-300 border border-sky-500/30"
                          : "bg-zinc-700 text-zinc-300 border border-zinc-600"
                      }`}>
                        {msg.role === "user" ? "U" : "AI"}
                      </div>
                      <div className={`max-w-[80%] px-3.5 py-2.5 rounded-xl text-sm leading-relaxed ${
                        msg.role === "user"
                          ? "bg-sky-500/10 border border-sky-500/15 text-sky-100"
                          : "bg-zinc-800/60 border border-zinc-700/40 text-zinc-300"
                      }`}>
                        {msg.content}
                      </div>
                    </div>
                  ))}
                </div>

                {/* 판정 보고서 */}
                {battleLog.judge_report && (
                  <div className="px-6 py-4 border-t border-zinc-800/60 bg-zinc-950/40">
                    <p className="text-[11px] text-zinc-500 font-medium uppercase tracking-wider mb-2">판정 보고서</p>
                    <p className="text-xs text-zinc-400 leading-relaxed line-clamp-3">{battleLog.judge_report}</p>
                  </div>
                )}
              </>
            ) : (
              <div className="flex items-center justify-center py-20 text-zinc-600 text-sm">배틀 데이터를 불러올 수 없습니다.</div>
            )}
          </div>
        </div>
      )}

      {/* 헤더 */}
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-zinc-100">신고 처리</h1>
        <p className="text-sm text-zinc-500 mt-1">유저 신고 내역을 검토하고 처리하세요.</p>
      </div>

      {/* 탭 */}
      <div className="flex items-center gap-1 mb-5 bg-zinc-900/60 border border-zinc-800/60 rounded-xl p-1 w-fit">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => { setStatusFilter(tab.value); setPage(1); }}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              statusFilter === tab.value
                ? "bg-zinc-800 text-zinc-100 shadow-sm"
                : "text-zinc-500 hover:text-zinc-300"
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${tab.dot}`} />
            {tab.label}
            {statusFilter === tab.value && total > 0 && (
              <span className="ml-1 px-1.5 py-0.5 rounded-md bg-zinc-700 text-zinc-300 text-[10px] font-semibold tabular-nums">
                {total}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* 테이블 */}
      <div className="rounded-xl border border-zinc-800/60 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-zinc-900/80 border-b border-zinc-800/60">
              <th className="px-5 py-3 text-left text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">신고자</th>
              <th className="px-5 py-3 text-left text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">유형</th>
              <th className="px-5 py-3 text-left text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">내용</th>
              <th className="px-5 py-3 text-left text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">배틀 로그</th>
              <th className="px-5 py-3 text-left text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">신고일</th>
              {statusFilter !== "pending"
                ? <th className="px-5 py-3 text-left text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">처리일</th>
                : <th className="px-5 py-3 text-left text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">액션</th>
              }
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/40 bg-[#09090b]">
            {loading ? (
              <TableSkeleton />
            ) : reports.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-20 text-center">
                  <div className="flex flex-col items-center gap-3 text-zinc-600">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                      statusFilter === "pending" ? "bg-amber-500/10" : "bg-zinc-800/60"
                    }`}>
                      {statusFilter === "pending" ? (
                        <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} className="text-amber-500/60">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                        </svg>
                      ) : (
                        <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} className="text-zinc-500">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-zinc-500">
                        {statusFilter === "pending" ? "처리 대기 중인 신고가 없습니다" : `${currentTab?.label} 신고가 없습니다`}
                      </p>
                      {statusFilter === "pending" && (
                        <p className="text-xs text-zinc-600 mt-1">모든 신고가 처리되었습니다</p>
                      )}
                    </div>
                  </div>
                </td>
              </tr>
            ) : reports.map((r) => (
              <tr key={r.id} className="hover:bg-zinc-900/40 transition-colors">
                <td className="px-5 py-3.5">
                  <span className="text-zinc-300 font-medium">{r.reporter_username}</span>
                </td>
                <td className="px-5 py-3.5">
                  <span className={`px-2 py-0.5 rounded-md text-xs font-medium border ${
                    r.reason === "bug" ? "bg-red-500/10 border-red-500/20 text-red-400" :
                    r.reason === "ai_quality" ? "bg-sky-500/10 border-sky-500/20 text-sky-400" :
                    r.reason === "offensive" ? "bg-orange-500/10 border-orange-500/20 text-orange-400" :
                    "bg-zinc-800 border-zinc-700/60 text-zinc-300"
                  }`}>
                    {REASON_LABEL[r.reason] ?? r.reason}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-zinc-400 text-xs max-w-[200px] truncate" title={r.description}>{r.description || "—"}</td>
                <td className="px-5 py-3.5">
                  {r.reported_battle_id ? (
                    <button
                      onClick={() => openBattleLog(r.reported_battle_id!)}
                      className="inline-flex items-center gap-1.5 text-[10px] text-sky-400 hover:text-sky-300 bg-sky-500/10 hover:bg-sky-500/15 border border-sky-500/20 px-2 py-1 rounded-md transition-colors font-mono"
                    >
                      <svg width="10" height="10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                      {r.reported_battle_id.slice(0, 8)}…
                    </button>
                  ) : <span className="text-zinc-700 text-xs">—</span>}
                </td>
                <td className="px-5 py-3.5 text-zinc-600 text-xs tabular-nums">{r.created_at}</td>
                {statusFilter !== "pending" ? (
                  <td className="px-5 py-3.5 text-zinc-500 text-xs tabular-nums">{r.resolved_at ?? "—"}</td>
                ) : (
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openResolve(r, "resolved")}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20 hover:border-emerald-500/30 transition-all"
                      >
                        처리
                      </button>
                      <button
                        onClick={() => openResolve(r, "dismissed")}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-800 text-zinc-400 hover:bg-zinc-700 border border-zinc-700/60 transition-all"
                      >
                        기각
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 페이지네이션 */}
      {total > 0 && (
        <div className="flex items-center justify-between mt-4">
          <span className="text-sm text-zinc-600">
            {((page - 1) * 20) + 1}–{Math.min(page * 20, total)} / {total.toLocaleString()}건
          </span>
          <div className="flex items-center gap-1">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1.5 text-sm bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-lg text-zinc-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              이전
            </button>
            <span className="px-4 py-1.5 text-sm text-zinc-500">{page} / {totalPages || 1}</span>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 text-sm bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-lg text-zinc-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              다음
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
