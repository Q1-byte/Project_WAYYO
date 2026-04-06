"use client";

import { useEffect, useRef, useState } from "react";

interface Badge {
  id: number;
  badge_key: string;
  name: string;
  description: string;
  icon_url: string;
  condition_type: string;
  condition_value: number;
  created_at: string;
}

const EMPTY_FORM = {
  badge_key: "",
  name: "",
  description: "",
  icon_url: "",
  condition_type: "manual",
  condition_value: 0,
};

interface Toast { msg: string; ok: boolean }

function ToastBanner({ toast, onClose }: { toast: Toast | null; onClose: () => void }) {
  if (!toast) return null;
  return (
    <div className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-sm mb-5 ${
      toast.ok
        ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
        : "bg-red-500/10 border-red-500/20 text-red-400"
    }`}>
      <div className="flex items-center gap-2">
        {toast.ok ? (
          <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        ) : (
          <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        )}
        {toast.msg}
      </div>
      <button onClick={onClose} className="opacity-60 hover:opacity-100 transition-opacity">
        <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}

const INPUT_CLS = "w-full bg-zinc-800/60 border border-zinc-700/60 rounded-lg px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 outline-none focus:border-zinc-500 transition-colors";

export default function AdminBadgesPage() {
  const [badges, setBadges] = useState<Badge[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY_FORM);
  const [grantUserId, setGrantUserId] = useState("");
  const [grantBadgeKey, setGrantBadgeKey] = useState("");
  const [toast, setToast] = useState<Toast | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const notify = (msg: string, ok: boolean) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 4000);
  };

  const load = () => {
    setLoading(true);
    fetch("/api/admin/badges")
      .then((r) => r.json())
      .then((d) => setBadges(d.badges ?? []))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const addBadge = async () => {
    if (!form.badge_key || !form.name) { notify("badge_key와 name은 필수입니다.", false); return; }
    const res = await fetch("/api/admin/badges", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) { setForm(EMPTY_FORM); notify("배지가 추가되었습니다.", true); load(); }
    else { const d = await res.json(); notify(d.error ?? "오류 발생", false); }
  };

  const deleteBadge = async (id: number) => {
    await fetch(`/api/admin/badges/${id}`, { method: "DELETE" });
    setDeleteId(null);
    notify("배지가 삭제되었습니다.", true);
    load();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const d = await res.json();
    if (res.ok) {
      setForm((f) => ({ ...f, icon_url: d.url }));
      notify("이미지가 업로드되었습니다.", true);
    } else {
      notify(d.error ?? "업로드 실패", false);
    }
    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const grantBadge = async () => {
    if (!grantUserId || !grantBadgeKey) { notify("User ID와 Badge Key를 입력하세요.", false); return; }
    const res = await fetch("/api/admin/badges/grant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: grantUserId, badgeKey: grantBadgeKey }),
    });
    const d = await res.json();
    notify(res.ok ? "배지가 지급되었습니다." : (d.error ?? "오류 발생"), res.ok);
    if (res.ok) { setGrantUserId(""); setGrantBadgeKey(""); }
  };

  return (
    <>
      {/* 삭제 확인 모달 */}
      {deleteId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setDeleteId(null)} />
          <div className="relative bg-zinc-900 border border-zinc-800 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <h3 className="text-base font-semibold text-zinc-100 mb-1">배지 삭제</h3>
            <p className="text-sm text-zinc-400 mb-6">이 배지를 삭제하면 되돌릴 수 없습니다. 계속하시겠습니까?</p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setDeleteId(null)} className="px-4 py-2 text-sm text-zinc-400 hover:text-zinc-200 transition-colors">취소</button>
              <button onClick={() => deleteBadge(deleteId)} className="px-4 py-2 text-sm font-medium rounded-lg bg-red-600 hover:bg-red-500 text-white transition-colors">삭제</button>
            </div>
          </div>
        </div>
      )}

      <div>
        <div className="mb-6">
          <h1 className="text-xl font-semibold text-zinc-100">배지 관리</h1>
          <p className="text-sm text-zinc-500 mt-1">배지를 생성, 수정, 삭제하고 유저에게 지급하세요.</p>
        </div>

        <ToastBanner toast={toast} onClose={() => setToast(null)} />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
          {/* 배지 추가 */}
          <div className="bg-zinc-900/50 border border-zinc-800/60 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-5">
              <div className="w-7 h-7 rounded-lg bg-sky-500/10 border border-sky-500/20 flex items-center justify-center">
                <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2} className="text-sky-400">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <h2 className="text-sm font-semibold text-zinc-200">새 배지 추가</h2>
            </div>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] text-zinc-500 font-medium uppercase tracking-wider block mb-1.5">Badge Key *</label>
                  <input placeholder="first_win" value={form.badge_key} onChange={(e) => setForm((f) => ({ ...f, badge_key: e.target.value }))} className={INPUT_CLS} />
                </div>
                <div>
                  <label className="text-[11px] text-zinc-500 font-medium uppercase tracking-wider block mb-1.5">이름 *</label>
                  <input placeholder="첫 승리" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className={INPUT_CLS} />
                </div>
              </div>
              <div>
                <label className="text-[11px] text-zinc-500 font-medium uppercase tracking-wider block mb-1.5">설명</label>
                <input placeholder="배지 설명" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className={INPUT_CLS} />
              </div>
              <div>
                <label className="text-[11px] text-zinc-500 font-medium uppercase tracking-wider block mb-1.5">아이콘 이미지</label>
                <div className="flex items-center gap-3">
                  {/* 미리보기 */}
                  <div className="w-11 h-11 rounded-xl border border-zinc-700/60 bg-zinc-800/60 flex items-center justify-center shrink-0 overflow-hidden">
                    {form.icon_url ? (
                      <img src={form.icon_url} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} className="text-zinc-600">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    )}
                  </div>
                  <div className="flex-1 flex flex-col gap-1.5">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                      className="hidden"
                      onChange={handleFileUpload}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg bg-zinc-800/60 border border-zinc-700/60 text-sm text-zinc-300 hover:bg-zinc-700/60 transition-colors disabled:opacity-50"
                    >
                      {uploading ? (
                        <>
                          <span className="w-3.5 h-3.5 border-2 border-zinc-500 border-t-zinc-300 rounded-full animate-spin" />
                          업로드 중...
                        </>
                      ) : (
                        <>
                          <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                          </svg>
                          이미지 업로드
                        </>
                      )}
                    </button>
                    <input
                      placeholder="/badge/... 또는 https://..."
                      value={form.icon_url}
                      onChange={(e) => setForm((f) => ({ ...f, icon_url: e.target.value }))}
                      className={`${INPUT_CLS} text-xs`}
                    />
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] text-zinc-500 font-medium uppercase tracking-wider block mb-1.5">조건 타입</label>
                  <input placeholder="manual" value={form.condition_type} onChange={(e) => setForm((f) => ({ ...f, condition_type: e.target.value }))} className={INPUT_CLS} />
                </div>
                <div>
                  <label className="text-[11px] text-zinc-500 font-medium uppercase tracking-wider block mb-1.5">조건 값</label>
                  <input type="number" value={form.condition_value} onChange={(e) => setForm((f) => ({ ...f, condition_value: Number(e.target.value) }))} className={INPUT_CLS} />
                </div>
              </div>
            </div>
            <button onClick={addBadge} className="mt-4 w-full py-2.5 bg-sky-500 hover:bg-sky-400 text-white text-sm font-medium rounded-lg transition-colors">
              배지 추가
            </button>
          </div>

          {/* 배지 지급 */}
          <div className="bg-zinc-900/50 border border-zinc-800/60 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-5">
              <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2} className="text-emerald-400">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v13m0-13V6a4 4 0 014-4h0a4 4 0 014 4v2M4 21h16" />
                </svg>
              </div>
              <h2 className="text-sm font-semibold text-zinc-200">유저에게 배지 지급</h2>
            </div>
            <div className="space-y-3 mb-4">
              <div>
                <label className="text-[11px] text-zinc-500 font-medium uppercase tracking-wider block mb-1.5">User ID</label>
                <input placeholder="UUID 입력" value={grantUserId} onChange={(e) => setGrantUserId(e.target.value)} className={INPUT_CLS} />
              </div>
              <div>
                <label className="text-[11px] text-zinc-500 font-medium uppercase tracking-wider block mb-1.5">Badge Key</label>
                <input placeholder="first_win" value={grantBadgeKey} onChange={(e) => setGrantBadgeKey(e.target.value)} className={INPUT_CLS} />
              </div>
              {badges.length > 0 && (
                <div>
                  <label className="text-[11px] text-zinc-500 font-medium uppercase tracking-wider block mb-1.5">또는 목록에서 선택</label>
                  <select
                    value={grantBadgeKey}
                    onChange={(e) => setGrantBadgeKey(e.target.value)}
                    className={INPUT_CLS}
                  >
                    <option value="">배지 선택</option>
                    {badges.map((b) => (
                      <option key={b.id} value={b.badge_key}>{b.name} ({b.badge_key})</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
            <button onClick={grantBadge} className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium rounded-lg transition-colors">
              배지 지급
            </button>
          </div>
        </div>

        {/* 배지 목록 */}
        <div className="rounded-xl border border-zinc-800/60 overflow-hidden">
          <div className="bg-zinc-900/80 border-b border-zinc-800/60 px-5 py-3.5 flex items-center justify-between">
            <p className="text-sm font-medium text-zinc-300">배지 목록</p>
            <span className="text-xs text-zinc-600">{badges.length}개</span>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-zinc-900/40 border-b border-zinc-800/40">
                <th className="px-5 py-3 text-left text-[11px] font-semibold text-zinc-500 uppercase tracking-wider w-12">아이콘</th>
                <th className="px-5 py-3 text-left text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">Key</th>
                <th className="px-5 py-3 text-left text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">이름</th>
                <th className="px-5 py-3 text-left text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">설명</th>
                <th className="px-5 py-3 text-left text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">조건</th>
                <th className="px-5 py-3 text-left text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">추가일</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/40 bg-[#09090b]">
              {loading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <tr key={i} className="border-b border-zinc-800/40">
                    {Array.from({ length: 7 }).map((__, j) => (
                      <td key={j} className="px-5 py-4"><div className="h-4 bg-zinc-800 rounded animate-pulse" /></td>
                    ))}
                  </tr>
                ))
              ) : badges.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-16 text-center">
                    <div className="flex flex-col items-center gap-2 text-zinc-600">
                      <svg width="32" height="32" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138..." />
                      </svg>
                      <p className="text-sm">등록된 배지가 없습니다</p>
                    </div>
                  </td>
                </tr>
              ) : badges.map((b) => (
                <tr key={b.id} className="hover:bg-zinc-900/40 transition-colors group">
                  <td className="px-5 py-3.5">
                    <div className="w-8 h-8 rounded-lg border border-zinc-700/60 bg-zinc-800/60 flex items-center justify-center overflow-hidden">
                      {b.icon_url ? (
                        <img src={b.icon_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} className="text-zinc-600">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <code className="text-xs text-sky-400 bg-sky-500/10 border border-sky-500/15 px-2 py-0.5 rounded-md">{b.badge_key}</code>
                  </td>
                  <td className="px-5 py-3.5 font-medium text-zinc-200">{b.name}</td>
                  <td className="px-5 py-3.5 text-zinc-500 text-xs max-w-[200px] truncate">{b.description}</td>
                  <td className="px-5 py-3.5">
                    <span className="text-xs text-zinc-400 bg-zinc-800 border border-zinc-700/60 px-2 py-0.5 rounded-md">
                      {b.condition_type} / {b.condition_value}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-zinc-600 text-xs tabular-nums">{b.created_at?.split("T")[0]}</td>
                  <td className="px-5 py-3.5">
                    <button
                      onClick={() => setDeleteId(b.id)}
                      className="opacity-0 group-hover:opacity-100 px-2.5 py-1 rounded-md text-xs font-medium bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-all"
                    >
                      삭제
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
