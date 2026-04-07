"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import Image from "next/image";

const CHARACTERS = [
  { id: "maenggeumyeon", name: "맹금연", title: "물음표 살인마", desc: "웃으면서 기 다 빨아먹는 질문 폭격기. \"왜요?\" 무한 루프.", difficulty: "Normal", unlockCost: null, age: "30대 초반", keyword: "왜요?" },
  { id: "chadongwi", name: "차동휘", title: "엑셀 인간", desc: "은테 안경 치켜올리며 출처만 따지는 팩트 집착남.", difficulty: "Normal", unlockCost: 500, age: "30대 중후반", keyword: "뇨피셜" },
  { id: "seojian", name: "서지안", title: "가스라이팅 달인", desc: "논리에서 밀리면 즉시 피해자 모드로 전환하는 감성 빌런.", difficulty: "Hard", unlockCost: 1500, age: "20대 후반", keyword: "왜 그렇게 공격적으로" },
  { id: "dogyeongja", name: "도경자", title: "도덕적 훈장님", desc: "모든 논리를 유교 사상과 근본으로 짓누르는 훈장님.", difficulty: "Hard", unlockCost: 3000, age: "60대 초반", keyword: "근본이 안 됐어" },
  { id: "yunjz", name: "윤제트", title: "쿨병 종결자", desc: "에어팟 맥스 끼고 유저의 장문을 ㅋ 한 글자로 제압하는 MZ 끝판왕.", difficulty: "Expert", unlockCost: -1, age: "20대 초반", keyword: "알빠노" },
];

const RANDOM_TOPICS = [
  // 음식
  "라면 vs 라멘",
  "치킨 vs 피자",
  "탕수육 부먹 vs 찍먹",
  "짜장면 vs 짬뽕",
  "초밥 vs 회",
  "삼겹살 vs 갈비",
  "족발 vs 보쌈",
  "떡볶이 vs 순대",
  "냉면 vs 막국수",
  "국밥 vs 국수",
  "파스타 vs 리조또",
  "빙수 vs 아이스크림",
  "달달한 거 vs 매운 거",
  "콜라 vs 사이다",
  "맥주 vs 소주",
  "커피 vs 차",
  // 일상/라이프스타일
  "개 vs 고양이",
  "여름 vs 겨울",
  "봄 vs 가을",
  "비 오는 날 vs 맑은 날",
  "아침형 인간 vs 저녁형 인간",
  "짧은 잠 vs 긴 잠",
  "혼밥 vs 같이 밥",
  "독방 vs 룸메이트",
  "계획파 vs 즉흥파",
  "수다쟁이 vs 과묵한 사람",
  "완벽주의 vs 대충주의",
  "빠르게 vs 정확하게",
  "멀티태스킹 vs 한 우물 파기",
  "반려동물 있는 삶 vs 없는 삶",
  // 테크/미디어
  "아이폰 vs 안드로이드",
  "넷플릭스 vs 유튜브",
  "인스타그램 vs 틱톡",
  "카카오톡 vs 문자",
  "통화 vs 영상통화",
  "데스크탑 vs 노트북",
  "에어컨 vs 선풍기",
  "현금 vs 카드",
  "영화관 vs OTT",
  "책 vs 영화",
  // 이동/공간
  "버스 vs 지하철",
  "자가용 vs 대중교통",
  "새 차 vs 중고차",
  "아파트 vs 단독주택",
  "도심 vs 외곽",
  "월세 vs 전세",
  "한식 vs 양식",
  "독서실 vs 카페",
  "도시 vs 시골",
  "서울 vs 지방",
  // 여행/취미
  "산 vs 바다",
  "국내여행 vs 해외여행",
  "캠핑 vs 호텔",
  "혼자 여행 vs 단체 여행",
  "등산 vs 자전거",
  "조깅 vs 수영",
  "헬스 vs 요가",
  "축구 vs 농구",
  "게임 vs 운동",
  "라이브 공연 vs 음원 스트리밍",
  "클래식 음악 vs 힙합",
  // 인생/가치관
  "재택근무 vs 사무실 출근",
  "창업 vs 취업",
  "돈 많은 백수 vs 돈 없는 직장인",
  "자유로운 직업 vs 안정적인 직업",
  "천재 vs 노력가",
  "운 vs 실력",
  "외모 vs 능력",
  "IQ vs EQ",
  "암기력 vs 이해력",
  "문과 vs 이과",
  "결혼 vs 비혼",
  "솔직한 친구 vs 착한 척하는 친구",
  "고백 vs 고백 받기",
  "첫사랑 vs 마지막 사랑",
  "장거리 연애 vs 근거리 연애",
  // 상상/판타지
  "순간이동 vs 투명인간",
  "과거로 vs 미래로",
  "기억 삭제 vs 기억 추가",
  "시간 정지 vs 시간 되감기",
  "무한 돈 vs 무한 시간",
  "불사신 vs 예언 능력",
  "하늘을 나는 능력 vs 물속 호흡",
  "로봇 vs 마법사",
  "외계인 vs 귀신",
  "공룡 vs 용",
  "슈퍼히어로 vs 빌런",
  "지구 탈출 vs 지구 수호",
  "혼자 사는 삶 vs 같이 사는 삶",
  "과거 기억 vs 미래 기억",
  // 추가
  "드럼 vs 기타",
  "성격파 배우 vs 외모파 배우",
  "흑백영화 vs 컬러영화",
  "전자책 vs 종이책",
  "새벽 감성 vs 밤 감성",
  "단거 커피 vs 아아",
  "편의점 vs 마트",
  "택시 vs 버스",
  "엘리베이터 vs 계단",
];

const ROUNDS = [1, 3, 5, 7];

const DIFFICULTY_STYLE: Record<string, { badge: string; glow: string }> = {
  Normal: { badge: "text-emerald-400 bg-emerald-400/10 border-emerald-400/20", glow: "" },
  Hard: { badge: "text-orange-400 bg-orange-400/10 border-orange-400/20", glow: "" },
  Expert: { badge: "text-red-400 bg-red-400/10 border-red-400/20", glow: "" },
};

export default function BattleSetupPage() {
  const { data: session, status, update } = useSession();
  const router = useRouter();
  const [topic, setTopic] = useState("");
  const [rounds, setRounds] = useState(3);
  const [characterId, setCharacterId] = useState("maenggeumyeon");
  const [loading, setLoading] = useState(false);
  const [totalPoints, setTotalPoints] = useState<number | null>(null);
  const [unlockedChars, setUnlockedChars] = useState<string[]>([]);
  const [unlockedBadges, setUnlockedBadges] = useState<string[]>([]);
  const [unlocking, setUnlocking] = useState<string | null>(null);

  useEffect(() => {
    if (status === "authenticated") {
      fetch("/api/characters")
        .then(r => r.json())
        .then(d => {
          setTotalPoints(d.totalPoints ?? 0);
          setUnlockedChars(d.unlockedChars ?? []);
          setUnlockedBadges(d.unlockedBadges ?? []);
        });
    }
  }, [status]);

  if (status === "unauthenticated") {
    router.replace("/login");
    return null;
  }

  // 윤제트 뱃지 조건
  const YUNJZ_BADGES = ["ten_wins", "maenggeumyeon_killer"];
  const yunjzBadgesMet = YUNJZ_BADGES.every(b => unlockedBadges.includes(b));
  const missingYunjzBadges = YUNJZ_BADGES.filter(b => !unlockedBadges.includes(b));
  const BADGE_NAMES: Record<string, string> = {
    ten_wins: "10승 달성",
    maenggeumyeon_killer: "맹금연 킬러",
  };

  const isUnlocked = (char: typeof CHARACTERS[0]) =>
    char.unlockCost === null || unlockedChars.includes(char.id);

  const handleUnlock = async (char: typeof CHARACTERS[0], e: React.MouseEvent) => {
    setUnlocking(char.id);
    const res = await fetch("/api/characters", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ characterId: char.id }),
    });
    const data = await res.json();
    if (res.ok) {
      setUnlockedChars(prev => [...prev, char.id]);
      setTotalPoints(data.remainingPoints);
      setCharacterId(char.id);
      update(); // 세션 강제 갱신 → Navbar 포인트 즉시 반영
    } else {
      alert(data.error ?? "해금에 실패했습니다.");
    }
    setUnlocking(null);
  };

  const handleStart = async () => {
    if (!topic.trim()) return alert("토론 주제를 입력해주세요.");
    setLoading(true);
    try {
      const userId = (session?.user as { id?: string })?.id;
      if (!userId) throw new Error("로그인이 필요합니다.");
      const res = await fetch("/api/battle/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, topic, totalRounds: rounds, characterId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      sessionStorage.setItem("battleSession", JSON.stringify(data.sessionState));
      sessionStorage.setItem("userProfile", data.userProfile ?? "");
      router.push("/battle/play");
    } catch (err) {
      alert("배틀 시작에 실패했습니다.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const selected = CHARACTERS.find((c) => c.id === characterId);

  return (
    <div className="min-h-screen px-4 py-10">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-black tracking-tight mb-1">배틀 설정</h1>
        <p className="text-white/40 text-sm mb-8">주제와 상대를 선택하고 논리의 링에 올라서라</p>

        {/* Topic */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2.5">
            <label className="text-xs font-semibold text-white/50 uppercase tracking-widest">토론 주제</label>
            <button
              onClick={() => setTopic(RANDOM_TOPICS[Math.floor(Math.random() * RANDOM_TOPICS.length)])}
              className="flex items-center gap-1.5 text-xs text-sky-400 hover:text-sky-300 bg-sky-400/10 hover:bg-sky-400/15 border border-sky-400/20 px-2.5 py-1 rounded-lg transition-all active:scale-95"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              랜덤 주제
            </button>
          </div>
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleStart()}
            placeholder="예: 라면 vs 라멘 / 직접 입력도 가능"
            className="w-full bg-white/[0.04] border border-white/[0.1] rounded-xl px-4 py-3.5 text-white placeholder-white/20 focus:outline-none focus:border-white/30 transition-colors text-sm"
          />
        </div>

        {/* Rounds */}
        <div className="mb-8">
          <label className="block text-xs font-semibold text-white/50 uppercase tracking-widest mb-2.5">라운드 수</label>
          <div className="flex gap-2">
            {ROUNDS.map((r) => (
              <button
                key={r}
                onClick={() => setRounds(r)}
                className={`flex-1 py-2.5 rounded-lg font-bold text-sm transition-all ${
                  rounds === r
                    ? "bg-sky-600 text-white shadow-[0_0_20px_rgba(14,165,233,0.3)]"
                    : "bg-white/[0.04] border border-white/[0.08] text-white/50 hover:text-white hover:border-white/20"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        {/* Characters */}
        <div className="mb-8">
          <label className="block text-xs font-semibold text-white/50 uppercase tracking-widest mb-3">상대 선택</label>

          <div className="flex flex-col gap-3">
            {CHARACTERS.map((char) => {
              const unlocked = isUnlocked(char);
              const isSelected = characterId === char.id;
              const isYunjz = char.id === "yunjz";
              const canAfford = isYunjz
                ? yunjzBadgesMet && (totalPoints ?? 0) >= 2000
                : char.unlockCost !== null && (totalPoints ?? 0) >= char.unlockCost;

              return (
                <div key={char.id} className="flex items-stretch gap-3">
                  <div
                    onClick={() => unlocked && setCharacterId(char.id)}
                    className={`relative flex items-center gap-4 flex-1 rounded-2xl border text-left transition-all overflow-hidden ${
                      !unlocked
                        ? "border-white/[0.05] bg-white/[0.02] opacity-50"
                        : isSelected
                        ? "border-sky-500/50 bg-sky-500/[0.06] shadow-[0_0_24px_rgba(14,165,233,0.12)] cursor-pointer"
                        : "border-white/[0.08] bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.05] cursor-pointer"
                    }`}
                  >
                    {/* 캐릭터 이미지 */}
                    <div className="relative w-20 h-20 sm:w-36 sm:h-36 lg:w-56 lg:h-56 flex-shrink-0 rounded-l-2xl overflow-hidden bg-white/[0.04]">
                      <Image
                        src={`/characters/${char.id}.png`}
                        alt={char.name}
                        fill
                        className="object-cover object-top"
                      />
                      {!unlocked && (
                        <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                          <div className="w-10 h-10 rounded-full bg-black/60 border border-white/20 flex items-center justify-center">
                            <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} className="text-white/50">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                            </svg>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 정보 */}
                    <div className="flex-1 py-3 pr-4">
                      <div className="flex items-center justify-between mb-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-black text-white text-base">{char.name}</span>
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${DIFFICULTY_STYLE[char.difficulty].badge}`}>
                            {char.difficulty}
                          </span>
                        </div>
                        {!unlocked && (
                          <span className="text-[10px] text-yellow-500/80 bg-yellow-500/10 border border-yellow-500/20 px-2 py-0.5 rounded-md font-bold">
                            {isYunjz ? "뱃지 + 2,000pt" : `${char.unlockCost!.toLocaleString()}pt`}
                          </span>
                        )}
                      </div>

                      <div className="text-[11px] text-white/30 mb-1.5">{char.age} · {char.title}</div>
                      <div className="text-[12px] text-white/50 leading-relaxed mb-2">{char.desc}</div>
                      <div className="inline-block text-[11px] text-white/30 bg-white/[0.05] border border-white/[0.08] rounded px-2 py-0.5 font-medium">
                        "{char.keyword}"
                      </div>

                      {/* 언락 버튼 */}
                      {!unlocked && (
                        <div className="mt-3 flex flex-col gap-2">
                          {/* 윤제트 뱃지 조건 표시 */}
                          {isYunjz && (
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {YUNJZ_BADGES.map(b => (
                                <span
                                  key={b}
                                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${
                                    unlockedBadges.includes(b)
                                      ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
                                      : "text-white/25 bg-white/[0.03] border-white/[0.08]"
                                  }`}
                                >
                                  {unlockedBadges.includes(b) ? "✓ " : ""}{BADGE_NAMES[b]}
                                </span>
                              ))}
                            </div>
                          )}
                          <button
                            onClick={(e) => { e.stopPropagation(); if (canAfford) handleUnlock(char, e); }}
                            disabled={!canAfford || unlocking === char.id}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all active:scale-95 w-fit ${
                              canAfford
                                ? "bg-yellow-500/15 border border-yellow-500/30 text-yellow-400 hover:bg-yellow-500/25"
                                : "bg-white/[0.04] border border-white/[0.08] text-white/20 cursor-not-allowed"
                            }`}
                          >
                            {unlocking === char.id ? (
                              <span className="w-3 h-3 border border-white/30 border-t-white/60 rounded-full animate-spin" />
                            ) : (
                              <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M8 11V7a4 4 0 018 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
                              </svg>
                            )}
                            {isYunjz
                              ? canAfford ? "2,000pt로 해금" : `2,000pt 필요${missingYunjzBadges.length > 0 ? " · 뱃지 미달성" : ""}`
                              : canAfford ? `${char.unlockCost!.toLocaleString()}pt로 해금` : `${char.unlockCost!.toLocaleString()}pt 필요`
                            }
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 배틀 시작 버튼 — 선택된 캐릭터에만 표시 */}
                  <div className={`flex flex-col justify-center transition-all duration-300 overflow-hidden ${
                    isSelected && unlocked ? "w-24 opacity-100" : "w-0 opacity-0"
                  }`}>
                    <button
                      onClick={handleStart}
                      disabled={loading || !topic.trim()}
                      className="h-full w-24 flex flex-col items-center justify-center gap-2 bg-red-600 hover:bg-red-500 disabled:bg-white/[0.06] disabled:text-white/20 disabled:cursor-not-allowed text-white font-black text-xs rounded-2xl transition-all active:scale-[0.98] shadow-[0_0_24px_rgba(220,38,38,0.3)] hover:shadow-[0_0_32px_rgba(220,38,38,0.5)]"
                    >
                      {loading ? (
                        <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <>
                          <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                          </svg>
                          <span>배틀<br />시작</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
}
