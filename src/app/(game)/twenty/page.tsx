"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type Phase = "select" | "setup_ai" | "playing" | "result";
type Mode = "user_guess" | "ai_guess";
type Message = { role: "ai" | "user"; content: string };
type Result = { win: boolean; word?: string; message: string };

const MAX_QUESTIONS = 20;

// 아이콘
const IcoTarget = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="text-sky-400">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.59 14.37a6 6 0 01-5.84 7.38v-4.8m5.84-2.58a14.98 14.98 0 006.16-12.12A14.98 14.98 0 009.631 8.41m5.96 5.96a14.926 14.926 0 01-5.841 2.58m-.119-8.54a6 6 0 00-7.381 5.84h4.8m2.581-5.84a14.927 14.927 0 00-2.58 5.84m2.699 2.7c-.103.021-.207.041-.311.06a15.09 15.09 0 01-2.448-2.448 14.9 14.9 0 01.06-.312m-2.24 2.39a4.493 4.493 0 00-1.757 4.306 4.493 4.493 0 004.306-1.758M16.5 9a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z" />
  </svg>
);

export default function TwentyQuestionsPage() {
  const { status } = useSession();
  const router = useRouter();

  const [phase, setPhase] = useState<Phase>("select");
  const [mode, setMode] = useState<Mode>("user_guess");
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [guessInput, setGuessInput] = useState("");
  const [showGuessInput, setShowGuessInput] = useState(false);
  const [questionCount, setQuestionCount] = useState(0);
  const [wordToken, setWordToken] = useState("");
  const [userWord, setUserWord] = useState("");
  const [userWordInput, setUserWordInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const historyRef = useRef<{ role: string; content: string }[]>([]);

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
  }, [status, router]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const call = async (body: object) => {
    const res = await fetch("/api/twenty", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return res.json();
  };

  const addMsg = (role: "ai" | "user", content: string) => {
    setMessages((p) => [...p, { role, content }]);
    historyRef.current = [
      ...historyRef.current,
      { role: role === "ai" ? "assistant" : "user", content },
    ];
  };

  /* ── 유저가 맞추기 시작 ── */
  const startUserGuess = async () => {
    setLoading(true);
    setMode("user_guess");
    try {
      const data = await call({ mode: "user_guess", action: "start" });
      setWordToken(data.wordToken);
      historyRef.current = [];
      setMessages([{ role: "ai", content: data.message }]);
      historyRef.current = [{ role: "assistant", content: data.message }];
      setPhase("playing");
    } finally {
      setLoading(false);
    }
  };

  /* ── AI가 맞추기 시작 ── */
  const startAiGuess = async () => {
    if (!userWordInput.trim()) return;
    setLoading(true);
    const word = userWordInput.trim();
    setUserWord(word);
    setMode("ai_guess");
    try {
      const data = await call({ mode: "ai_guess", action: "start" });
      historyRef.current = [];
      setMessages([{ role: "ai", content: data.message }]);
      historyRef.current = [{ role: "assistant", content: data.message }];
      setPhase("playing");
    } finally {
      setLoading(false);
    }
  };

  /* ── 유저가 맞추기: 질문 전송 ── */
  const sendQuestion = async () => {
    if (!input.trim() || loading || questionCount >= MAX_QUESTIONS) return;
    const q = input.trim();
    setInput("");
    addMsg("user", q);
    setLoading(true);
    const newCount = questionCount + 1;
    setQuestionCount(newCount);

    try {
      if (newCount >= MAX_QUESTIONS) {
        const data = await call({ mode: "user_guess", action: "timeout", wordToken });
        addMsg("ai", data.message);
        setResult({ win: false, word: data.word, message: data.message });
        setPhase("result");
        return;
      }
      const data = await call({
        mode: "user_guess",
        action: "question",
        question: q,
        history: historyRef.current,
        wordToken,
      });
      addMsg("ai", data.message);
    } finally {
      setLoading(false);
    }
  };

  /* ── 유저가 맞추기: 정답 제출 ── */
  const submitGuess = async () => {
    if (!guessInput.trim() || loading) return;
    const g = guessInput.trim();
    setGuessInput("");
    setShowGuessInput(false);
    addMsg("user", `[정답 제출] ${g}`);
    setLoading(true);

    try {
      const data = await call({ mode: "user_guess", action: "guess", guess: g, wordToken });
      addMsg("ai", data.message);
      if (data.isCorrect) {
        setResult({ win: true, word: g, message: data.message });
        setPhase("result");
      }
    } finally {
      setLoading(false);
    }
  };

  /* ── AI가 맞추기: 유저 답변 전송 ── */
  const sendAnswer = async (answer: string) => {
    if (loading || questionCount >= MAX_QUESTIONS) return;
    addMsg("user", answer);
    setLoading(true);
    const newCount = questionCount + 1;
    setQuestionCount(newCount);

    try {
      if (newCount >= MAX_QUESTIONS) {
        const data = await call({ mode: "ai_guess", action: "timeout" });
        addMsg("ai", data.message);
        setResult({ win: true, message: "서지안이 20번을 다 써도 못 맞췄어요!" });
        setPhase("result");
        return;
      }

      const data = await call({
        mode: "ai_guess",
        action: "answer",
        answer,
        history: historyRef.current,
        questionCount: newCount,
      });
      addMsg("ai", data.message);

      if (data.guessWord) {
        const normalize = (s: string) => s.trim().replace(/\s/g, "").toLowerCase();
        const isCorrect = normalize(data.guessWord) === normalize(userWord);
        if (isCorrect) {
          setResult({ win: false, word: userWord, message: `정답은 "${userWord}"였습니다. 서지안이 맞혔네요.` });
          setPhase("result");
        }
        // 틀리면 게임 계속 — 질문 횟수만 차감됨 (이미 newCount로 차감됨)
      }
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setPhase("select");
    setMessages([]);
    setInput("");
    setGuessInput("");
    setShowGuessInput(false);
    setQuestionCount(0);
    setWordToken("");
    setUserWord("");
    setUserWordInput("");
    setResult(null);
    historyRef.current = [];
  };

  const charId = mode === "user_guess" ? "dogyeongja" : "seojian";
  const charName = mode === "user_guess" ? "도경자" : "서지안";
  const charTitle = mode === "user_guess" ? "도덕적 훈장님" : "가스라이팅 달인";
  const charColor = mode === "user_guess"
    ? "bg-orange-500/20 text-orange-300 border-orange-500/30"
    : "bg-purple-500/20 text-purple-300 border-purple-500/30";

  /* ──── 모드 선택 화면 ──── */
  if (phase === "select") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-black text-white mb-2">스무고개</h1>
          <p className="text-sm text-white/30">20번의 질문으로 답을 맞춰라</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-xl">

          {/* 내가 맞추기 */}
          <button
            onClick={startUserGuess}
            disabled={loading}
            className="group flex flex-col items-center gap-4 p-6 bg-white/[0.03] hover:bg-orange-500/[0.07] border border-white/[0.07] hover:border-orange-500/30 rounded-2xl transition-all disabled:opacity-50"
          >
            <div className={`w-56 h-72 rounded-2xl border overflow-hidden ${charColor} group-hover:shadow-[0_0_30px_rgba(249,115,22,0.25)] transition-shadow`}>
              <img src="/characters/dogyeongja.png" alt="도경자" className="w-full h-full object-cover object-top" />
            </div>
            <div className="text-center">
              <p className="text-base font-black text-white mb-0.5">내가 맞춰볼게</p>
              <p className="text-xs text-white/30">도경자가 생각한 걸 맞춰라</p>
            </div>
          </button>

          {/* AI가 맞추기 — 잠금 */}
          <div className="relative flex flex-col items-center gap-4 p-6 bg-white/[0.03] border border-white/[0.07] rounded-2xl opacity-50 cursor-not-allowed select-none">
            <div className="w-56 h-72 rounded-2xl border overflow-hidden bg-purple-500/20 border-purple-500/30 relative">
              <img src="/characters/seojian.png" alt="서지안" className="w-full h-full object-cover object-top grayscale" />
              {/* 자물쇠 오버레이 */}
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 rounded-2xl gap-2">
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="text-white/60">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                </svg>
                <span className="text-xs text-white/50 font-bold">준비 중</span>
              </div>
            </div>
            <div className="text-center">
              <p className="text-base font-black text-white/60 mb-0.5">AI가 맞춰봐</p>
              <p className="text-xs text-white/20">서지안이 20번 안에 맞춰야 해</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ──── AI가 맞추기 준비 화면 ──── */
  if (phase === "setup_ai") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4">
        <div className="w-full max-w-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-16 rounded-xl border overflow-hidden bg-purple-500/20 border-purple-500/30">
              <img src="/characters/seojian.png" alt="서지안" className="w-full h-full object-cover object-top" />
            </div>
            <div>
              <p className="text-base font-black text-white">서지안</p>
              <p className="text-xs text-purple-400/60">가스라이팅 달인이 맞춰볼게요</p>
            </div>
          </div>
          <p className="text-sm text-white/50 mb-3">생각할 단어를 입력하세요</p>
          <input
            type="text"
            value={userWordInput}
            onChange={(e) => setUserWordInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && startAiGuess()}
            placeholder="예: 사과, 자동차, 바다..."
            className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-4 py-3 text-white placeholder-white/20 outline-none focus:border-white/25 transition-colors text-sm mb-3"
          />
          <div className="flex gap-2">
            <button
              onClick={() => setPhase("select")}
              className="flex-1 py-3 text-sm text-white/40 hover:text-white/70 transition-colors"
            >
              취소
            </button>
            <button
              onClick={startAiGuess}
              disabled={!userWordInput.trim() || loading}
              className="flex-1 py-3 bg-purple-600 hover:bg-purple-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-sm rounded-xl transition-colors"
            >
              {loading ? "시작 중..." : "시작"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ──── 결과 화면 ──── */
  if (phase === "result" && result) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4">
        <div className="w-full max-w-sm text-center">
          <div className={`w-16 h-16 mx-auto rounded-2xl border flex items-center justify-center mb-5 ${
            result.win
              ? "bg-sky-500/20 border-sky-500/30 shadow-[0_0_30px_rgba(14,165,233,0.2)]"
              : "bg-red-500/20 border-red-500/30 shadow-[0_0_30px_rgba(239,68,68,0.2)]"
          }`}>
            {result.win ? (
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-sky-400">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            ) : (
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-red-400">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 9.75l4.5 4.5m0-4.5l-4.5 4.5M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            )}
          </div>
          <h2 className={`text-2xl font-black mb-1 ${result.win ? "text-sky-300" : "text-red-400"}`}>
            {result.win ? "승리" : "패배"}
          </h2>
          {result.word && (
            <p className="text-sm text-white/40 mb-4">
              정답: <span className="text-white font-bold">{result.word}</span>
            </p>
          )}
          <div className="bg-white/[0.03] border border-white/[0.07] rounded-xl px-4 py-3 text-sm text-white/50 mb-6 text-left">
            {messages[messages.length - 1]?.content}
          </div>
          <div className="flex gap-3">
            <button
              onClick={reset}
              className="flex-1 py-3 bg-white/[0.05] hover:bg-white/[0.08] border border-white/[0.08] text-white font-bold text-sm rounded-xl transition-colors"
            >
              다시 하기
            </button>
            <button
              onClick={() => router.push("/")}
              className="flex-1 py-3 bg-sky-600 hover:bg-sky-500 text-white font-bold text-sm rounded-xl transition-colors"
            >
              홈으로
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ──── 게임 플레이 화면 ──── */
  const progress = (questionCount / MAX_QUESTIONS) * 100;
  const remaining = MAX_QUESTIONS - questionCount;
  const progressColor = remaining <= 5 ? "bg-red-500" : remaining <= 10 ? "bg-orange-400" : "bg-sky-500";

  return (
    <div className="min-h-screen bg-[#08080f] flex flex-col">

      {/* Header */}
      <div className="border-b border-white/[0.06] px-4 py-3 sticky top-14 z-20 bg-[#08080f]/90 backdrop-blur-sm">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-2.5">
            <div className="flex items-center gap-2">
              <div className={`w-7 h-9 rounded-lg border overflow-hidden ${charColor}`}>
                <img src={`/characters/${charId}.png`} alt={charName} className="w-full h-full object-cover object-top" />
              </div>
              <div>
                <p className="text-xs font-bold text-white/70">{charName}</p>
                <p className="text-[10px] text-white/25">{charTitle}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <IcoTarget />
              <span className={`text-sm font-black ${remaining <= 5 ? "text-red-400" : "text-white/60"}`}>
                {remaining}
              </span>
              <span className="text-xs text-white/20">/ {MAX_QUESTIONS}</span>
            </div>
          </div>
          <div className="h-1 bg-white/[0.06] rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${progressColor}`}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6">
        <div className="max-w-2xl mx-auto space-y-4">
          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
              {msg.role === "ai" && (
                <div className={`w-8 h-11 rounded-lg border mr-2.5 shrink-0 mt-0.5 overflow-hidden ${charColor}`}>
                  <img src={`/characters/${charId}.png`} alt={charName} className="w-full h-full object-cover object-top" />
                </div>
              )}
              <div className={`max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === "user"
                  ? "bg-white/[0.08] border border-white/[0.1] text-white rounded-br-sm"
                  : "bg-white/[0.04] border border-white/[0.07] text-white/90 rounded-bl-sm"
              }`}>
                {msg.role === "ai" && (
                  <p className="text-[10px] font-bold text-white/30 mb-1 uppercase tracking-wide">{charName}</p>
                )}
                <p className="whitespace-pre-wrap">{msg.content}</p>
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className={`w-8 h-11 rounded-lg border mr-2.5 shrink-0 overflow-hidden ${charColor}`}>
                <img src={`/characters/${charId}.png`} alt={charName} className="w-full h-full object-cover object-top" />
              </div>
              <div className="bg-white/[0.04] border border-white/[0.07] rounded-2xl rounded-bl-sm px-4 py-3">
                <div className="flex gap-1.5 items-center h-5">
                  {[0, 150, 300].map((d) => (
                    <span key={d} className="w-1.5 h-1.5 bg-white/30 rounded-full animate-bounce" style={{ animationDelay: `${d}ms` }} />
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

          {/* 유저가 맞추기: 정답 입력창 */}
          {mode === "user_guess" && showGuessInput && (
            <div className="mb-3 flex gap-2">
              <input
                type="text"
                value={guessInput}
                onChange={(e) => setGuessInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && submitGuess()}
                placeholder="정답 입력..."
                className="flex-1 bg-sky-950/40 border border-sky-500/30 rounded-xl px-4 py-2.5 text-white placeholder-white/20 outline-none focus:border-sky-500/60 transition-colors text-sm"
              />
              <button
                onClick={submitGuess}
                disabled={!guessInput.trim() || loading}
                className="px-4 py-2.5 bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white text-sm font-bold rounded-xl transition-colors"
              >
                제출
              </button>
              <button
                onClick={() => { setShowGuessInput(false); setGuessInput(""); }}
                className="px-3 py-2.5 text-white/30 hover:text-white/60 transition-colors"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          )}

          {/* 유저가 맞추기: 질문 입력 */}
          {mode === "user_guess" && (
            <div className="flex gap-2">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendQuestion(); } }}
                placeholder="질문하세요... (예: 살아있는 건가요?)"
                rows={2}
                disabled={loading || questionCount >= MAX_QUESTIONS}
                className="flex-1 bg-white/[0.04] border border-white/[0.08] rounded-xl px-4 py-3 text-white placeholder-white/20 resize-none focus:outline-none focus:border-white/25 transition-colors disabled:opacity-40 text-sm"
              />
              <div className="flex flex-col gap-2">
                <button
                  onClick={sendQuestion}
                  disabled={loading || !input.trim() || questionCount >= MAX_QUESTIONS}
                  className="flex-1 px-4 bg-white/[0.06] hover:bg-white/[0.1] disabled:opacity-30 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl transition-all border border-white/[0.08]"
                >
                  질문
                </button>
                <button
                  onClick={() => setShowGuessInput(true)}
                  disabled={loading || messages.length < 2}
                  className="flex-1 px-4 bg-sky-600/80 hover:bg-sky-500 disabled:opacity-30 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl transition-all"
                >
                  정답!
                </button>
              </div>
            </div>
          )}

          {/* AI가 맞추기: 예/아니요/애매해요 버튼 */}
          {mode === "ai_guess" && (
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: "네", style: "bg-sky-600/80 hover:bg-sky-500 text-white" },
                { label: "아니요", style: "bg-red-600/70 hover:bg-red-500 text-white" },
                { label: "애매해요", style: "bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.08] text-white/70" },
              ].map(({ label, style }) => (
                <button
                  key={label}
                  onClick={() => sendAnswer(label)}
                  disabled={loading || questionCount >= MAX_QUESTIONS}
                  className={`py-3.5 font-bold text-sm rounded-xl transition-all disabled:opacity-30 disabled:cursor-not-allowed ${style}`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
