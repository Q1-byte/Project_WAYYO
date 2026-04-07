"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const CHARACTER_INFO: Record<string, { name: string; initial: string; color: string; title: string }> = {
  maenggeumyeon: { name: "맹금연", initial: "맹", color: "bg-pink-500/20 text-pink-300 border-pink-500/30",    title: "물음표 살인마" },
  chadongwi:     { name: "차동휘", initial: "차", color: "bg-blue-500/20 text-blue-300 border-blue-500/30",    title: "엑셀 인간" },
  seojian:       { name: "서지안", initial: "서", color: "bg-purple-500/20 text-purple-300 border-purple-500/30", title: "가스라이팅 달인" },
  dogyeongja:    { name: "도경자", initial: "도", color: "bg-orange-500/20 text-orange-300 border-orange-500/30", title: "도덕적 훈장님" },
  yunjz:         { name: "윤제트", initial: "윤", color: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30", title: "쿨병 종결자" },
};

interface SessionState {
  userId: string;
  topic: string;
  totalRounds: number;
  round: number;
  angerGauge: number;
  errorCount: number;
  history: { role: string; content: string }[];
  battleLog: { role: string; content: string }[];
  characterId: string;
}

interface Message {
  role: "user" | "ai";
  content: string;
  round: number;
}

export default function BattlePlayPage() {
  const { status } = useSession();
  const router = useRouter();

  const [sessionState, setSessionState] = useState<SessionState | null>(null);
  const [userProfile, setUserProfile] = useState<string>("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [battleDone, setBattleDone] = useState(false);
  const [showRageToast, setShowRageToast] = useState(false);
  const [hintData, setHintData] = useState<{ tips: string[] } | null>(null);
  const [hintLoading, setHintLoading] = useState(false);
  const [hintsUsed, setHintsUsed] = useState(0);
  const bottomRef = useRef<HTMLDivElement>(null);
  const rageActivatedRef = useRef(false);
  const MAX_HINTS = 3;

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
      return;
    }
    const saved = sessionStorage.getItem("battleSession");
    const profile = sessionStorage.getItem("userProfile");
    if (!saved) {
      router.replace("/battle/setup");
      return;
    }
    setSessionState(JSON.parse(saved));
    setUserProfile(profile ?? "");
  }, [status, router]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (!sessionState) return;
    if (sessionState.angerGauge >= 71 && !rageActivatedRef.current) {
      rageActivatedRef.current = true;
      setShowRageToast(true);
      const t = setTimeout(() => setShowRageToast(false), 3500);
      return () => clearTimeout(t);
    }
  }, [sessionState?.angerGauge]);

  const handleSend = async () => {
    if (!input.trim() || loading || !sessionState) return;

    const userMsg = input.trim();
    const currentRound = sessionState.round;
    setInput("");
    setLoading(true);

    setMessages((prev) => [
      ...prev,
      { role: "user", content: userMsg, round: currentRound },
    ]);

    // 빈 AI 메시지 먼저 추가 (스트리밍으로 채워짐)
    setMessages((prev) => [
      ...prev,
      { role: "ai", content: "", round: currentRound },
    ]);

    try {
      const response = await fetch("/api/battle/turn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userMessage: userMsg, sessionState, userProfile }),
      });

      if (!response.body) throw new Error("No stream");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const event of events) {
          const line = event.trim();
          if (!line.startsWith("data: ")) continue;

          let data: { type: string; text?: string; sessionState?: typeof sessionState; isLastRound?: boolean; judgeResult?: unknown; pointsEarned?: number; battleId?: string; winStreak?: number; error?: string };
          try {
            data = JSON.parse(line.slice(6));
          } catch {
            continue;
          }

          if (data.type === "text" && data.text) {
            setMessages((prev) => {
              const updated = [...prev];
              const last = updated[updated.length - 1];
              if (last?.role === "ai") {
                updated[updated.length - 1] = { ...last, content: last.content + data.text! };
              }
              return updated;
            });
          } else if (data.type === "done" && data.sessionState) {
            setSessionState(data.sessionState);
            sessionStorage.setItem("battleSession", JSON.stringify(data.sessionState));

            if (data.isLastRound) {
              sessionStorage.setItem("judgeResult", JSON.stringify(data.judgeResult));
              sessionStorage.setItem("pointsEarned", String(data.pointsEarned));
              if (data.battleId) sessionStorage.setItem("battleId", data.battleId);
              if (data.winStreak !== undefined) sessionStorage.setItem("winStreak", String(data.winStreak));
              sessionStorage.removeItem("battleSession");
              sessionStorage.removeItem("userProfile");
              setBattleDone(true);
            }
          } else if (data.type === "error") {
            throw new Error(data.error);
          }
        }
      }
    } catch (err) {
      console.error(err);
      // 빈 AI 메시지 제거
      setMessages((prev) => prev.filter((m, i) => !(i === prev.length - 1 && m.role === "ai" && m.content === "")));
      alert("오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  };

  const fetchHint = async () => {
    if (!sessionState || hintLoading || hintsUsed >= MAX_HINTS) return;
    const aiMessages = messages.filter((m) => m.role === "ai");
    if (aiMessages.length === 0) return;

    setHintLoading(true);
    setHintData(null);
    try {
      const res = await fetch("/api/battle/hint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          battleLog: sessionState.battleLog,
          characterId: sessionState.characterId,
        }),
      });
      const data = await res.json();
      if (data.tips) {
        setHintData({ tips: data.tips });
        setHintsUsed((p) => p + 1);
      }
    } catch {
      /* silent */
    } finally {
      setHintLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!sessionState) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-400 animate-pulse">배틀 준비 중...</div>
      </div>
    );
  }

  const charInfo = CHARACTER_INFO[sessionState.characterId ?? "maenggeumyeon"] ?? CHARACTER_INFO["maenggeumyeon"];

  const isRageMode = sessionState.angerGauge >= 71;

  const angerColor =
    sessionState.angerGauge >= 71
      ? "bg-red-500"
      : sessionState.angerGauge >= 31
      ? "bg-orange-400"
      : "bg-green-500";

  const angerLabel =
    sessionState.angerGauge >= 71
      ? "폭주 모드"
      : sessionState.angerGauge >= 31
      ? "비꼬는 천재"
      : "차가운 AI";

  return (
    <div className="h-dvh bg-[#08080f] flex flex-col overflow-hidden">

      {/* 폭주 모드 화면 글로우 오버레이 */}
      {isRageMode && (
        <div className="pointer-events-none fixed inset-0 z-40">
          <div className="absolute inset-0 shadow-[inset_0_0_120px_rgba(239,68,68,0.1)]" />
          <div className="absolute inset-0 border border-red-500/20 animate-pulse" />
        </div>
      )}

      {/* 폭주 모드 토스트 */}
      <div className={`fixed top-20 left-1/2 -translate-x-1/2 z-50 transition-all duration-500 ${
        showRageToast ? "translate-y-0 opacity-100" : "-translate-y-4 opacity-0 pointer-events-none"
      }`}>
        <div className="flex items-center gap-3 bg-zinc-950 border border-red-500/50 rounded-xl px-5 py-3.5 shadow-[0_0_40px_rgba(239,68,68,0.25)]">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-red-400 shrink-0">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
          </svg>
          <div>
            <p className="text-sm font-black text-red-400 tracking-wide">폭주 모드 돌입</p>
            <p className="text-[11px] text-zinc-500 mt-0.5">상대가 통제를 잃어가고 있다</p>
          </div>
        </div>
      </div>

      {/* Header */}
      <div className="border-b border-white/[0.06] px-4 py-3 backdrop-blur-sm bg-[#08080f]/80 sticky top-14 z-20">
        <div className="max-w-2xl mx-auto">
          <div className="flex justify-between items-center mb-2.5">
            <h2 className="text-xs font-medium text-white/40 truncate max-w-[200px]">
              {sessionState.topic}
            </h2>
            <span className="text-xs font-bold text-white/70 bg-white/[0.06] px-2.5 py-1 rounded-full">
              R{Math.min(sessionState.round, sessionState.totalRounds)} / {sessionState.totalRounds}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[11px] text-white/30 w-16 shrink-0">{angerLabel}</span>
            <div className="flex-1 h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-700 ${angerColor}`}
                style={{ width: `${sessionState.angerGauge}%` }}
              />
            </div>
            <span className={`text-xs font-bold w-8 text-right ${
              sessionState.angerGauge >= 71 ? "text-red-400" :
              sessionState.angerGauge >= 31 ? "text-orange-400" : "text-emerald-400"
            }`}>
              {sessionState.angerGauge}
            </span>
            <span className="text-[11px] text-white/25 shrink-0">오류 {sessionState.errorCount}</span>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6">
        <div className="max-w-2xl mx-auto space-y-5">
          {messages.length === 0 && (
            <div className="flex flex-col items-center text-white/20 mt-12">
              <div className={`w-40 h-52 rounded-2xl border overflow-hidden mb-4 transition-all duration-700 ${charInfo.color} ${isRageMode ? "shadow-[0_0_50px_rgba(239,68,68,0.4)] border-red-500/40" : ""}`}>
                <img
                  src={`/characters/${sessionState.characterId}.png`}
                  alt={charInfo.name}
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <p className="text-xs text-white/30 font-semibold mb-1">{charInfo.name} · {charInfo.title}</p>
              <p className="font-semibold">첫 번째 발언을 입력하세요</p>
              <p className="text-sm mt-1 text-white/15">{charInfo.name}이(가) 기다리고 있습니다.</p>
            </div>
          )}

          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
              {msg.role === "ai" && (
                <div className={`w-10 h-14 rounded-xl border mr-2.5 shrink-0 mt-0.5 overflow-hidden transition-all duration-700 ${charInfo.color} ${isRageMode ? "shadow-[0_0_16px_rgba(239,68,68,0.45)]" : ""}`}>
                  <img
                    src={`/characters/${sessionState.characterId}.png`}
                    alt={charInfo.name}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              )}
              <div className={`max-w-[78%] rounded-2xl px-4 py-3 ${
                msg.role === "user"
                  ? "bg-white/[0.08] border border-white/[0.1] text-white rounded-br-sm"
                  : isRageMode
                  ? "bg-red-950/30 border border-red-500/20 text-white/90 rounded-bl-sm"
                  : "bg-white/[0.04] border border-white/[0.07] text-white/90 rounded-bl-sm"
              }`}>
                {msg.role === "ai" && (
                  <div className="text-[10px] text-sky-400/70 mb-1.5 font-semibold tracking-wide uppercase">
                    {charInfo.name} · R{msg.round}
                  </div>
                )}
                <p className="text-sm whitespace-pre-wrap leading-relaxed">
                  {msg.role === "ai"
                    ? msg.content.replace(/\[⚡ 논리 분석 결과\][\s\S]*/, "").trim()
                    : msg.content}
                </p>
              </div>
            </div>
          ))}

          {loading && messages[messages.length - 1]?.content === "" && (
            <div className="flex justify-start">
              <div className={`w-10 h-14 rounded-xl border mr-2.5 shrink-0 overflow-hidden transition-all duration-700 ${charInfo.color} ${isRageMode ? "shadow-[0_0_16px_rgba(239,68,68,0.45)]" : ""}`}>
                <img
                  src={`/characters/${sessionState.characterId}.png`}
                  alt={charInfo.name}
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="bg-white/[0.04] border border-white/[0.07] rounded-2xl rounded-bl-sm px-4 py-3">
                <div className="flex gap-1.5 items-center h-5">
                  {[0, 150, 300].map((delay) => (
                    <span key={delay} className="w-1.5 h-1.5 bg-white/30 rounded-full animate-bounce" style={{ animationDelay: `${delay}ms` }} />
                  ))}
                </div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Input */}
      <div className="border-t border-white/[0.06] px-4 py-4 bg-[#08080f]/90 backdrop-blur-sm">
        <div className="max-w-2xl mx-auto">

          {/* 힌트 카드 */}
          {hintData && (
            <div className="mb-3 bg-sky-950/50 border border-sky-500/25 rounded-xl px-4 py-3.5">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[11px] font-black text-sky-400 tracking-widest uppercase">반박 전략</span>
                <button
                  onClick={() => setHintData(null)}
                  className="text-white/20 hover:text-white/50 transition-colors"
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="space-y-2">
                {hintData.tips.map((tip, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-sky-400 shrink-0 mt-0.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                    <span className="text-sm text-white/75 leading-snug">{tip}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {battleDone ? (
            <button
              onClick={() => router.push("/battle/result")}
              className="w-full inline-flex items-center justify-center gap-2 py-4 bg-yellow-500 hover:bg-yellow-400 text-black font-black text-base rounded-xl transition-all active:scale-[0.99] shadow-[0_0_30px_rgba(234,179,8,0.3)]"
            >
              <svg width="17" height="17" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
              판정 보기
            </button>
          ) : (
            <div className="flex gap-2.5">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="반박하라... (Enter로 전송)"
                rows={2}
                disabled={loading || sessionState.round > sessionState.totalRounds}
                className="flex-1 bg-white/[0.04] border border-white/[0.08] rounded-xl px-4 py-3 text-white placeholder-white/20 resize-none focus:outline-none focus:border-white/25 transition-colors disabled:opacity-40 text-sm"
              />
              {/* 힌트 버튼 */}
              <button
                onClick={fetchHint}
                disabled={
                  hintLoading ||
                  loading ||
                  hintsUsed >= MAX_HINTS ||
                  messages.filter((m) => m.role === "ai").length === 0 ||
                  sessionState.round > sessionState.totalRounds
                }
                title={hintsUsed >= MAX_HINTS ? "힌트 소진" : `힌트 (${MAX_HINTS - hintsUsed}회 남음)`}
                className="flex flex-col items-center justify-center gap-1 px-3 bg-white/[0.04] hover:bg-sky-500/10 border border-white/[0.08] hover:border-sky-500/30 disabled:opacity-30 disabled:cursor-not-allowed rounded-xl transition-all active:scale-95 min-w-[48px]"
              >
                {hintLoading ? (
                  <span className="w-4 h-4 border-2 border-white/20 border-t-sky-400 rounded-full animate-spin" />
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-sky-400">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.59 14.37a6 6 0 01-5.84 7.38v-4.8m5.84-2.58a14.98 14.98 0 006.16-12.12A14.98 14.98 0 009.631 8.41m5.96 5.96a14.926 14.926 0 01-5.841 2.58m-.119-8.54a6 6 0 00-7.381 5.84h4.8m2.581-5.84a14.927 14.927 0 00-2.58 5.84m2.699 2.7c-.103.021-.207.041-.311.06a15.09 15.09 0 01-2.448-2.448 14.9 14.9 0 01.06-.312m-2.24 2.39a4.493 4.493 0 00-1.757 4.306 4.493 4.493 0 004.306-1.758M16.5 9a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z" />
                  </svg>
                )}
                <span className="text-[9px] text-white/30 font-bold">{MAX_HINTS - hintsUsed}</span>
              </button>
              <button
                onClick={handleSend}
                disabled={loading || !input.trim() || sessionState.round > sessionState.totalRounds}
                className="px-5 bg-sky-600 hover:bg-sky-500 disabled:bg-white/[0.05] disabled:text-white/20 disabled:cursor-not-allowed text-white font-bold rounded-xl transition-all active:scale-95 shadow-[0_0_20px_rgba(14,165,233,0.2)]"
              >
                <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
