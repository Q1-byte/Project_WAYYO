"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Image from "next/image";

const CHARACTERS = [
  { id: "maenggeumyeon", name: "맹금연", age: "30대 초반", title: "물음표 살인마", desc: "\"왜요?\" 무한 루프. 웃으면서 기 다 빨아먹는 질문 폭격기.", keyword: "왜요?" },
  { id: "chadongwi", name: "차동휘", age: "30대 중후반", title: "엑셀 인간", desc: "출처와 통계가 없으면 전부 뇨피셜. 레퍼런스 체크.", keyword: "뇨피셜" },
  { id: "seojian", name: "서지안", age: "20대 후반", title: "가스라이팅 달인", desc: "논리에서 밀리면 즉시 피해자 코스프레. 감성 빌런.", keyword: "왜 그렇게 공격적으로" },
  { id: "dogyeongja", name: "도경자", age: "60대 초반", title: "도덕적 훈장님", desc: "모든 논리를 도리와 근본으로 짓누르는 유교 훈장님.", keyword: "근본이 안 됐어" },
  { id: "yunjz", name: "윤제트", age: "20대 초반", title: "쿨병 종결자", desc: "장문은 안 읽음 ㅋ 알빠노? 에어팟맥스 MZ 끝판왕.", keyword: "알빠노" },
];

const FEATURES = [
  {
    icon: (
      <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    ),
    title: "실시간 논리 배틀",
    desc: "AI 캐릭터와 라운드별 논쟁, 즉각적인 스트리밍 응답으로 긴장감 넘치는 토론",
  },
  {
    icon: (
      <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.879 16.121A3 3 0 1012.015 11L11 14H9c0 .768.293 1.536.879 2.121z" />
      </svg>
    ),
    title: "분노 게이지 시스템",
    desc: "반박이 쌓일수록 AI가 점점 폭주 모드로 돌변한다",
  },
  {
    icon: (
      <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 21h8m-4-4v4M5 3h14M5 3a7 7 0 007 7 7 7 0 007-7M5 3H3a2 2 0 000 4c0 2.21 1.79 4 4 4M19 3h2a2 2 0 010 4c0 2.21-1.79 4-4 4" />
      </svg>
    ),
    title: "랭크 & 포인트",
    desc: "Bronze부터 Diamond까지, 논리 실력으로 올라가는 랭킹 시스템",
  },
  {
    icon: (
      <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
      </svg>
    ),
    title: "AI 판정 보고서",
    desc: "배틀 후 제3자 AI가 논리 오류와 전략을 심층 분석해 판정한다",
  },
];

export default function HomePage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-5 h-5 border-2 border-white/20 border-t-white/80 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">

      {/* ── HERO ─────────────────────────────────── */}
      <section
        className="relative flex flex-col items-center justify-center text-center px-4 overflow-hidden"
        style={{ minHeight: "calc(100vh - 4rem)" }}
      >
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[500px] bg-sky-500/[0.06] rounded-full blur-[140px]" />
          <div className="absolute bottom-0 left-1/4 w-[300px] h-[300px] bg-blue-600/[0.04] rounded-full blur-[100px]" />
        </div>

        <div className="relative z-10 flex flex-col items-center">
          {/* 배지 */}
          <div className="inline-flex items-center gap-2 bg-sky-500/10 border border-sky-500/20 text-sky-400 text-xs font-semibold px-4 py-2 rounded-full mb-10 tracking-widest uppercase mt-6">
            <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            AI 논리 배틀 플랫폼
          </div>

          {/* 로고 */}
          <Image
            src="/logo-removebg.png"
            alt="왜요 WAYYO"
            width={420}
            height={168}
            className="object-contain mb-6 drop-shadow-[0_0_60px_rgba(14,165,233,0.2)]"
            style={{ width: "100%", maxWidth: "420px", height: "auto" }}
            priority
          />

          {/* 마우스 스크롤 인디케이터 */}
          <div className="flex flex-col items-center mb-6 opacity-40">
            <div className="w-4 h-7 rounded-full border border-sky-400/60 flex justify-center pt-1.5 shadow-[0_0_8px_rgba(14,165,233,0.25)]">
              <div className="w-[2px] h-1.5 bg-sky-400 rounded-full animate-scroll-dot" />
            </div>
          </div>

          {/* 카피 */}
          <p className="text-white/60 text-2xl font-semibold leading-snug mb-3 max-w-lg">
            논리로 무장한 최악의 상대들이 기다린다
          </p>
          <p className="text-white/30 text-sm leading-relaxed mb-12 max-w-sm">
            질문 폭격, 팩트 집착, 가스라이팅, 유교 훈장, MZ 무관심 —<br />
            다섯 빌런을 논리로 쓰러뜨려라
          </p>

          {/* CTA */}
          {session ? (
            <div className="flex items-center gap-3">
              <button
                onClick={() => router.push("/battle/setup")}
                className="inline-flex items-center gap-2.5 px-8 py-3.5 bg-sky-500 hover:bg-sky-400 active:scale-[0.98] text-white font-black text-base rounded-2xl transition-all shadow-[0_0_48px_rgba(14,165,233,0.4)]"
              >
                <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                배틀 시작하기
              </button>
              <button
                onClick={() => router.push("/leaderboard")}
                className="inline-flex items-center gap-2 px-6 py-3.5 bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.1] text-white/60 hover:text-white font-semibold text-sm rounded-2xl transition-all"
              >
                <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 21h8m-4-4v4M5 3h14M5 3a7 7 0 007 7 7 7 0 007-7M5 3H3a2 2 0 000 4c0 2.21 1.79 4 4 4M19 3h2a2 2 0 010 4c0 2.21-1.79 4-4 4" />
                </svg>
                리더보드
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <button
                onClick={() => router.push("/login")}
                className="inline-flex items-center gap-2.5 px-10 py-3.5 bg-sky-500 hover:bg-sky-400 active:scale-[0.98] text-white font-black text-base rounded-2xl transition-all shadow-[0_0_48px_rgba(14,165,233,0.4)]"
              >
                <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                지금 시작하기
              </button>
              <p className="text-white/20 text-xs">Google 계정으로 무료 시작</p>
            </div>
          )}
        </div>
      </section>

      {/* ── CHARACTERS ───────────────────────────── */}
      <section className="px-6 py-32">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-xs font-bold text-sky-500/50 uppercase tracking-[0.2em] mb-3">Opponents</p>
            <h2 className="text-3xl font-black text-white mb-3">도전 가능한 상대</h2>
            <p className="text-white/30 text-sm">저들 중 하나라도 이길 수 있겠어?</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {CHARACTERS.map((c, i) => (
              <div
                key={c.id}
                className="group relative flex flex-col rounded-2xl border border-white/[0.07] bg-white/[0.02] overflow-hidden hover:border-sky-500/30 hover:bg-sky-500/[0.04] transition-all duration-300"
              >
                <div className="relative w-full aspect-square overflow-hidden bg-white/[0.03]">
                  <Image
                    src={`/characters/${c.id}.png`}
                    alt={c.name}
                    fill
                    className="object-cover object-top group-hover:scale-105 transition-transform duration-500"
                  />
                  {i > 0 && (
                    <div className="absolute top-2 right-2 bg-black/50 backdrop-blur-sm border border-white/10 rounded-lg p-1.5">
                      <svg width="10" height="10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} className="text-white/40">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                      </svg>
                    </div>
                  )}
                </div>
                <div className="p-5">
                  <div className="font-black text-white text-base mb-1">{c.name}</div>
                  <div className="text-xs text-sky-400/70 mb-2">{c.title}</div>
                  <div className="text-xs text-white/35 leading-relaxed mb-3">{c.desc}</div>
                  <div className="inline-block text-[11px] text-white/40 bg-white/[0.05] border border-white/[0.07] rounded px-2 py-0.5">
                    "{c.keyword}"
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ─────────────────────────── */}
      <section className="px-6 py-32 border-t border-white/[0.05]">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-xs font-bold text-sky-500/50 uppercase tracking-[0.2em] mb-3">How it works</p>
            <h2 className="text-3xl font-black text-white">게임 방식</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="flex gap-6 items-start p-8 rounded-2xl bg-white/[0.02] border border-white/[0.06] hover:border-white/[0.1] transition-colors"
              >
                <div className="w-12 h-12 rounded-xl bg-white/[0.05] border border-white/[0.08] flex items-center justify-center text-white/60 shrink-0">
                  {f.icon}
                </div>
                <div>
                  <div className="font-bold text-white text-base mb-2">{f.title}</div>
                  <div className="text-white/40 text-sm leading-relaxed">{f.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── BOTTOM CTA ───────────────────────────── */}
      <section className="border-t border-white/[0.05] px-6 py-32 text-center relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[500px] h-[250px] bg-sky-500/[0.05] rounded-full blur-[80px]" />
        </div>
        <div className="relative z-10">
          <h2 className="text-4xl font-black text-white mb-4">준비됐어?</h2>
          <p className="text-white/30 text-base mb-10">논리의 링 위에서 증명해봐</p>
          {session ? (
            <button
              onClick={() => router.push("/battle/setup")}
              className="inline-flex items-center gap-2.5 px-12 py-4 bg-sky-500 hover:bg-sky-400 active:scale-[0.98] text-white font-black text-base rounded-2xl transition-all shadow-[0_0_48px_rgba(14,165,233,0.35)]"
            >
              <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              배틀 시작하기
            </button>
          ) : (
            <button
              onClick={() => router.push("/login")}
              className="inline-flex items-center gap-2.5 px-12 py-4 bg-sky-500 hover:bg-sky-400 active:scale-[0.98] text-white font-black text-base rounded-2xl transition-all shadow-[0_0_48px_rgba(14,165,233,0.35)]"
            >
              <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              지금 시작하기
            </button>
          )}
        </div>
      </section>

      {/* Footer */}
      <div className="border-t border-white/[0.04] px-6 py-8 text-center">
        <p className="text-white/15 text-xs">© 2025 왜요 (WAYYO)</p>
      </div>

    </div>
  );
}
