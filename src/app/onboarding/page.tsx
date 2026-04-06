"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Image from "next/image";

export default function OnboardingPage() {
  const { data: session, update } = useSession();
  const router = useRouter();

  const user = session?.user as {
    realName?: string;
    image?: string;
  } | undefined;

  const AVATARS = [
    "/avatars/avatar_1.png",
    "/avatars/avatar_2.png",
    "/avatars/avatar_3.png",
    "/avatars/avatar_4.png",
    "/avatars/avatar_5.png",
    "/avatars/avatar_6.png",
  ];

  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [termsAgreed, setTermsAgreed] = useState(false);
  const [privacyAgreed, setPrivacyAgreed] = useState(false);
  const [marketingAgreed, setMarketingAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [checkStatus, setCheckStatus] = useState<"idle" | "checking" | "available" | "taken">("idle");
  const [checkMsg, setCheckMsg] = useState("");

  const handleUsernameChange = (val: string) => {
    // 띄어쓰기 차단
    setUsername(val.replace(/\s/g, ""));
    setCheckStatus("idle");
    setCheckMsg("");
  };

  const handleCheckUsername = async () => {
    const trimmed = username.trim();
    if (!trimmed) return;
    setCheckStatus("checking");
    setCheckMsg("");
    const res = await fetch(`/api/onboarding?username=${encodeURIComponent(trimmed)}`);
    const data = await res.json();
    if (!res.ok) {
      setCheckStatus("taken");
      setCheckMsg(data.error ?? "오류가 발생했습니다.");
    } else {
      setCheckStatus(data.available ? "available" : "taken");
      setCheckMsg(data.message ?? "");
    }
  };

  const allRequired = checkStatus === "available" && phone.trim() && termsAgreed && privacyAgreed;

  const handleSubmit = async () => {
    if (!allRequired) return;
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, phone, avatarUrl, termsAgreed, privacyAgreed, marketingAgreed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "오류가 발생했습니다.");
        return;
      }
      // 세션 갱신 후 홈으로
      await update();
      router.replace("/");
    } catch {
      setError("오류가 발생했습니다. 다시 시도해주세요.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-16">
      {/* 배경 글로우 */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] bg-sky-500/[0.05] rounded-full blur-[120px]" />
      </div>

      <div className="relative z-10 w-full max-w-md">
        {/* 로고 */}
        <div className="flex justify-center mb-10">
          <Image src="/logo-removebg.png" alt="왜요" width={120} height={48} className="object-contain" />
        </div>

        {/* 카드 */}
        <div className="bg-white/[0.03] border border-white/[0.08] rounded-3xl p-8">
          {/* 헤더 */}
          <div className="mb-8">
            {(avatarUrl || user?.image) && (
              <img
                src={avatarUrl || user?.image}
                alt=""
                className="w-14 h-14 rounded-full ring-2 ring-sky-500/30 mb-4 object-cover"
              />
            )}
            <h1 className="text-2xl font-black text-white mb-1">프로필 설정</h1>
            <p className="text-white/40 text-sm">
              {user?.realName && <span className="text-white/60">{user.realName}</span>}
              {user?.realName ? "님, 환영해요! " : "환영해요! "}
              배틀을 시작하기 전에 정보를 입력해주세요.
            </p>
          </div>

          {/* 아바타 선택 */}
          <div className="mb-6">
            <label className="block text-xs font-semibold text-white/40 uppercase tracking-widest mb-3">
              아바타 <span className="text-white/20 normal-case font-normal">(선택)</span>
            </label>
            <div className="grid grid-cols-6 gap-2">
              {AVATARS.map((src) => {
                const selected = avatarUrl === src;
                return (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setAvatarUrl(selected ? "" : src)}
                    className={`relative rounded-full overflow-hidden aspect-square transition-all ${
                      selected
                        ? "ring-2 ring-sky-500 scale-105"
                        : "ring-1 ring-white/10 hover:ring-white/30 hover:scale-105"
                    }`}
                  >
                    <img src={src} alt="" className="w-full h-full object-cover" />
                    {selected && (
                      <div className="absolute inset-0 bg-sky-500/20 flex items-center justify-center">
                        <svg className="w-4 h-4 text-white drop-shadow" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 닉네임 */}
          <div className="mb-5">
            <label className="block text-xs font-semibold text-white/40 uppercase tracking-widest mb-2">
              닉네임 <span className="text-sky-400">*</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={username}
                onChange={(e) => handleUsernameChange(e.target.value)}
                placeholder="사용할 닉네임을 입력하세요"
                maxLength={20}
                className={`flex-1 bg-white/[0.04] border rounded-xl px-4 py-3 text-white placeholder-white/20 focus:outline-none transition-colors text-sm ${
                  checkStatus === "available"
                    ? "border-emerald-500/50 focus:border-emerald-500"
                    : checkStatus === "taken"
                    ? "border-red-500/50 focus:border-red-500"
                    : "border-white/[0.08] focus:border-sky-500/50"
                }`}
              />
              <button
                type="button"
                onClick={handleCheckUsername}
                disabled={!username.trim() || checkStatus === "checking"}
                className="px-4 py-3 rounded-xl text-sm font-semibold shrink-0 transition-all disabled:opacity-30 disabled:cursor-not-allowed bg-white/[0.06] border border-white/[0.1] hover:bg-white/[0.1] text-white/70 hover:text-white"
              >
                {checkStatus === "checking" ? (
                  <span className="flex items-center gap-1.5">
                    <span className="w-3.5 h-3.5 border-2 border-white/20 border-t-white/60 rounded-full animate-spin" />
                    확인 중
                  </span>
                ) : "중복확인"}
              </button>
            </div>
            {checkMsg ? (
              <p className={`text-[11px] mt-1.5 flex items-center gap-1 ${
                checkStatus === "available" ? "text-emerald-400" : "text-red-400"
              }`}>
                {checkStatus === "available" ? (
                  <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                )}
                {checkMsg}
              </p>
            ) : (
              <p className="text-[11px] text-white/20 mt-1.5">띄어쓰기 불가 · 영문, 한글, 숫자 · 최대 20자</p>
            )}
          </div>

          {/* 전화번호 */}
          <div className="mb-7">
            <label className="block text-xs font-semibold text-white/40 uppercase tracking-widest mb-2">
              전화번호 <span className="text-sky-400">*</span>
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, "").slice(0, 11);
                const formatted =
                  digits.length <= 3 ? digits :
                  digits.length <= 7 ? `${digits.slice(0,3)}-${digits.slice(3)}` :
                  `${digits.slice(0,3)}-${digits.slice(3,7)}-${digits.slice(7)}`;
                setPhone(formatted);
              }}
              placeholder="010-0000-0000"
              className="w-full bg-white/[0.04] border border-white/[0.08] focus:border-sky-500/50 rounded-xl px-4 py-3 text-white placeholder-white/20 focus:outline-none transition-colors text-sm"
            />
          </div>

          {/* 약관 */}
          <div className="space-y-3 mb-7 pb-7 border-b border-white/[0.06]">
            {/* 전체 동의 */}
            <button
              onClick={() => {
                const all = !(termsAgreed && privacyAgreed && marketingAgreed);
                setTermsAgreed(all);
                setPrivacyAgreed(all);
                setMarketingAgreed(all);
              }}
              className="w-full flex items-center gap-3 p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.07] hover:bg-white/[0.05] transition-colors"
            >
              <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-colors flex-shrink-0 ${
                termsAgreed && privacyAgreed && marketingAgreed
                  ? "bg-sky-500 border-sky-500"
                  : "border-white/20"
              }`}>
                {termsAgreed && privacyAgreed && marketingAgreed && (
                  <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </div>
              <span className="text-sm font-bold text-white">전체 동의</span>
            </button>

            {/* 개별 항목 */}
            {[
              { label: "서비스 이용약관 동의", value: termsAgreed, setter: setTermsAgreed, required: true },
              { label: "개인정보 처리방침 동의", value: privacyAgreed, setter: setPrivacyAgreed, required: true },
              { label: "마케팅 수신 동의", value: marketingAgreed, setter: setMarketingAgreed, required: false },
            ].map((item) => (
              <button
                key={item.label}
                onClick={() => item.setter(!item.value)}
                className="w-full flex items-center gap-3 px-1 py-1 hover:opacity-80 transition-opacity"
              >
                <div className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-colors flex-shrink-0 ${
                  item.value ? "bg-sky-500 border-sky-500" : "border-white/20"
                }`}>
                  {item.value && (
                    <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
                <span className="text-sm text-white/50 text-left flex-1">{item.label}</span>
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                  item.required
                    ? "text-sky-400 bg-sky-400/10"
                    : "text-white/20 bg-white/[0.05]"
                }`}>
                  {item.required ? "필수" : "선택"}
                </span>
              </button>
            ))}
          </div>

          {/* 에러 */}
          {error && (
            <p className="text-red-400 text-sm mb-4 text-center">{error}</p>
          )}

          {/* 제출 */}
          <button
            onClick={handleSubmit}
            disabled={!allRequired || loading}
            className="w-full py-3.5 bg-sky-500 hover:bg-sky-400 disabled:bg-white/[0.06] disabled:text-white/20 disabled:cursor-not-allowed text-white font-black text-base rounded-xl transition-all active:scale-[0.99] shadow-[0_0_24px_rgba(14,165,233,0.3)]"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                저장 중...
              </span>
            ) : "시작하기 →"}
          </button>
        </div>
      </div>
    </div>
  );
}
