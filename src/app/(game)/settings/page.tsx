"use client";

import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const AVATARS = [
  "/avatars/avatar_1.png",
  "/avatars/avatar_2.png",
  "/avatars/avatar_3.png",
  "/avatars/avatar_4.png",
  "/avatars/avatar_5.png",
  "/avatars/avatar_6.png",
];

interface UserInfo {
  username: string;
  phone: string;
  bio: string;
  email: string;
  real_name: string;
  avatar_url: string;
}

export default function SettingsPage() {
  const { status, update } = useSession();
  const router = useRouter();

  const [info, setInfo] = useState<UserInfo | null>(null);
  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // 회원 탈퇴
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawInput, setWithdrawInput] = useState("");
  const [withdrawLoading, setWithdrawLoading] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") { router.replace("/login"); return; }
    if (status !== "authenticated") return;
    fetch("/api/settings").then(r => r.json()).then(d => {
      setInfo(d);
      setUsername(d.username ?? "");
      setPhone(d.phone ?? "");
      setBio(d.bio ?? "");
      setAvatarUrl(d.avatar_url ?? "");
    }).finally(() => setLoading(false));
  }, [status, router]);

  const handlePhoneChange = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 11);
    const formatted =
      digits.length <= 3 ? digits :
      digits.length <= 7 ? `${digits.slice(0, 3)}-${digits.slice(3)}` :
      `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
    setPhone(formatted);
  };

  const handleSave = async () => {
    if (!username.trim()) { setError("닉네임을 입력해주세요."); return; }
    setSaving(true);
    setError("");
    setSuccess(false);

    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, phone, bio, avatarUrl }),
    });
    const data = await res.json();

    setSaving(false);
    if (!res.ok) {
      setError(data.error ?? "저장에 실패했습니다.");
    } else {
      setSuccess(true);
      setInfo(prev => prev ? { ...prev, username, phone, bio, avatar_url: avatarUrl } : prev);
      update(); // 세션 강제 갱신 → Navbar 닉네임/아바타 즉시 반영
      setTimeout(() => setSuccess(false), 3000);
    }
  };

  const handleWithdraw = async () => {
    if (withdrawInput !== "탈퇴하기") return;
    setWithdrawLoading(true);
    await fetch("/api/settings", { method: "DELETE" });
    await signOut({ callbackUrl: "/" });
  };

  const isDirty = info && (
    username !== info.username ||
    phone !== (info.phone ?? "") ||
    bio !== (info.bio ?? "") ||
    avatarUrl !== (info.avatar_url ?? "")
  );

  if (loading || !info) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <span className="w-5 h-5 border-2 border-white/20 border-t-white/60 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen px-4 py-10">
      {/* 회원 탈퇴 확인 모달 */}
      {withdrawOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => { setWithdrawOpen(false); setWithdrawInput(""); }} />
          <div className="relative bg-zinc-900 border border-red-500/20 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center shrink-0">
                <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} className="text-red-400">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                </svg>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-zinc-100">정말 탈퇴하시겠습니까?</h3>
                <p className="text-xs text-zinc-500 mt-0.5">이 작업은 되돌릴 수 없습니다.</p>
              </div>
            </div>
            {/* 삭제 항목 안내 */}
            <div className="bg-red-500/5 border border-red-500/15 rounded-xl px-4 py-3 mb-4 space-y-1.5">
              <p className="text-xs font-semibold text-red-400 mb-2">탈퇴 시 다음 항목이 영구 삭제됩니다</p>
              {["모든 배틀 기록 및 전적", "포인트 및 랭킹 정보", "획득한 배지", "계정 정보"].map((item) => (
                <div key={item} className="flex items-center gap-2 text-xs text-zinc-400">
                  <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} className="text-red-400/70 shrink-0">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  {item}
                </div>
              ))}
            </div>
            <p className="text-xs text-zinc-400 mb-3">
              계속하려면 아래에 <span className="text-white font-semibold">탈퇴하기</span> 를 입력하세요.
            </p>
            <input
              autoFocus
              value={withdrawInput}
              onChange={(e) => setWithdrawInput(e.target.value)}
              placeholder="탈퇴하기"
              className="w-full bg-zinc-800/60 border border-zinc-700/60 rounded-lg px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 outline-none focus:border-red-500/50 transition-colors mb-4"
            />
            <div className="flex gap-3">
              <button
                onClick={() => { setWithdrawOpen(false); setWithdrawInput(""); }}
                className="flex-1 py-2.5 text-sm text-zinc-400 hover:text-zinc-200 transition-colors"
              >
                취소
              </button>
              <button
                onClick={handleWithdraw}
                disabled={withdrawInput !== "탈퇴하기" || withdrawLoading}
                className="flex-1 py-2.5 bg-red-600 hover:bg-red-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-lg transition-colors"
              >
                {withdrawLoading ? "처리 중..." : "탈퇴하기"}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-md mx-auto space-y-4">

        {/* Header */}
        <div className="flex items-center gap-3 mb-2">
          <button onClick={() => router.back()} className="text-white/40 hover:text-white transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h1 className="text-2xl font-black tracking-tight">개인정보 수정</h1>
        </div>

        {/* 현재 아바타 미리보기 */}
        <div className="flex justify-center py-2">
          <div className="relative">
            {avatarUrl ? (
              <img src={avatarUrl} alt="" className="w-20 h-20 rounded-full object-cover ring-2 ring-sky-500/40" />
            ) : (
              <div className="w-20 h-20 rounded-full bg-white/[0.08] flex items-center justify-center text-3xl font-black ring-2 ring-white/10">
                {info.username?.[0]?.toUpperCase()}
              </div>
            )}
          </div>
        </div>

        {/* 아바타 선택 */}
        <div className="bg-white/[0.03] border border-white/[0.07] rounded-2xl p-5">
          <label className="block text-xs font-semibold text-white/40 uppercase tracking-widest mb-3">
            아바타 선택
          </label>
          <div className="grid grid-cols-6 gap-2">
            {AVATARS.map((src) => {
              const selected = avatarUrl === src;
              return (
                <button
                  key={src}
                  onClick={() => setAvatarUrl(src)}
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

        {/* 닉네임 / 전화번호 / 자기소개 */}
        <div className="bg-white/[0.03] border border-white/[0.07] rounded-2xl p-5 space-y-5">
          <div>
            <label className="block text-xs font-semibold text-white/40 uppercase tracking-widest mb-2">
              닉네임 <span className="text-sky-400">*</span>
            </label>
            <input
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              maxLength={20}
              placeholder="닉네임 입력"
              className="w-full bg-white/[0.04] border border-white/[0.08] focus:border-sky-500/50 rounded-xl px-4 py-3 text-white placeholder-white/20 focus:outline-none transition-colors text-sm"
            />
            <p className="text-[11px] text-white/20 mt-1.5">영문, 한글, 숫자 · 최대 20자</p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-white/40 uppercase tracking-widest mb-2">
              전화번호
            </label>
            <input
              type="tel"
              value={phone}
              onChange={e => handlePhoneChange(e.target.value)}
              placeholder="010-0000-0000"
              className="w-full bg-white/[0.04] border border-white/[0.08] focus:border-sky-500/50 rounded-xl px-4 py-3 text-white placeholder-white/20 focus:outline-none transition-colors text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-white/40 uppercase tracking-widest mb-2">
              자기소개
            </label>
            <textarea
              value={bio}
              onChange={e => setBio(e.target.value)}
              maxLength={100}
              rows={3}
              placeholder="한 줄 자기소개 (선택)"
              className="w-full bg-white/[0.04] border border-white/[0.08] focus:border-sky-500/50 rounded-xl px-4 py-3 text-white placeholder-white/20 focus:outline-none transition-colors text-sm resize-none"
            />
            <p className="text-[11px] text-white/20 mt-1 text-right">{bio.length}/100</p>
          </div>
        </div>

        {error && <p className="text-red-400 text-sm text-center">{error}</p>}
        {success && <p className="text-sky-400 text-sm text-center">저장되었습니다.</p>}

        <button
          onClick={handleSave}
          disabled={!isDirty || saving}
          className="w-full py-3.5 bg-sky-500 hover:bg-sky-400 disabled:bg-white/[0.06] disabled:text-white/20 disabled:cursor-not-allowed text-white font-black text-base rounded-xl transition-all active:scale-[0.99] shadow-[0_0_24px_rgba(14,165,233,0.2)]"
        >
          {saving ? (
            <span className="flex items-center justify-center gap-2">
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              저장 중...
            </span>
          ) : "저장하기"}
        </button>

        {/* 회원 탈퇴 */}
        <div className="pt-4 border-t border-white/[0.05]">
          <button
            onClick={() => setWithdrawOpen(true)}
            className="text-xs text-white/20 hover:text-red-400 transition-colors"
          >
            회원 탈퇴
          </button>
        </div>

      </div>
    </div>
  );
}
