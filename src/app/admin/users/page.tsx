"use client";

import { useEffect, useState, useCallback } from "react";

interface UserRow {
  id: string;
  email: string;
  username: string;
  real_name: string;
  total_points: number;
  rank_tier: string;
  win_count: number;
  loss_count: number;
  total_battles: number;
  role: string;
  is_active: boolean;
  is_banned: boolean;
  created_at: string;
}

type ModalType = "ban" | "points" | "role" | null;

interface ModalState {
  type: ModalType;
  user: UserRow | null;
}

function TableSkeleton() {
  return (
    <>
      {Array.from({ length: 5 }).map((_, i) => (
        <tr key={i} className="border-b border-zinc-800/60">
          {Array.from({ length: 8 }).map((__, j) => (
            <td key={j} className="px-4 py-3.5">
              <div className="h-4 bg-zinc-800 rounded animate-pulse" style={{ width: `${60 + Math.random() * 40}%` }} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

function StatusBadge({ isBanned, isActive }: { isBanned: boolean; isActive: boolean }) {
  if (isBanned) return (
    <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-medium">
      <span className="w-1.5 h-1.5 rounded-full bg-red-400" />밴
    </span>
  );
  if (isActive) return (
    <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium">
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />활성
    </span>
  );
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-zinc-800 border border-zinc-700 text-zinc-500 text-xs font-medium">
      <span className="w-1.5 h-1.5 rounded-full bg-zinc-500" />비활성
    </span>
  );
}

function RoleBadge({ role }: { role: string }) {
  if (role === "admin") return (
    <span className="px-2 py-0.5 rounded-md bg-violet-500/10 border border-violet-500/20 text-violet-400 text-xs font-medium">admin</span>
  );
  return (
    <span className="px-2 py-0.5 rounded-md bg-zinc-800 border border-zinc-700 text-zinc-500 text-xs">user</span>
  );
}

function UserInitial({ username }: { username: string }) {
  const initial = (username?.[0] ?? "?").toUpperCase();
  return (
    <div className="w-8 h-8 rounded-full bg-sky-500/15 border border-sky-500/20 flex items-center justify-center text-xs font-bold text-sky-400 shrink-0">
      {initial}
    </div>
  );
}

// 모달
function Modal({ state, onClose, onConfirm }: {
  state: ModalState;
  onClose: () => void;
  onConfirm: (act: string, value?: string | number) => void;
}) {
  const [pts, setPts] = useState("");

  if (!state.type || !state.user) return null;
  const u = state.user;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-zinc-900 border border-zinc-800 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
        {state.type === "ban" && (
          <>
            <h3 className="text-base font-semibold mb-1 text-zinc-100">
              {u.is_banned ? "밴 해제" : "유저 밴"}
            </h3>
            <p className="text-sm text-zinc-400 mb-6">
              <span className="text-zinc-200 font-medium">{u.username}</span>
              {u.is_banned ? " 의 밴을 해제하시겠습니까?" : " 을 밴 처리하시겠습니까?"}
            </p>
            <div className="flex gap-3 justify-end">
              <button onClick={onClose} className="px-4 py-2 text-sm text-zinc-400 hover:text-zinc-200 transition-colors">취소</button>
              <button
                onClick={() => onConfirm(u.is_banned ? "unban" : "ban")}
                className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${u.is_banned ? "bg-emerald-600 hover:bg-emerald-500 text-white" : "bg-red-600 hover:bg-red-500 text-white"}`}
              >
                {u.is_banned ? "밴 해제" : "밴 처리"}
              </button>
            </div>
          </>
        )}
        {state.type === "points" && (
          <>
            <h3 className="text-base font-semibold mb-1 text-zinc-100">포인트 조정</h3>
            <p className="text-sm text-zinc-400 mb-4">
              <span className="text-zinc-200 font-medium">{u.username}</span> · 현재{" "}
              <span className="text-amber-400 font-bold">{u.total_points.toLocaleString()}</span> pt
            </p>
            <input
              autoFocus
              type="number"
              placeholder="조정값 (예: +500, -200)"
              value={pts}
              onChange={(e) => setPts(e.target.value)}
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 outline-none focus:border-sky-500 mb-4"
            />
            <div className="flex gap-3 justify-end">
              <button onClick={onClose} className="px-4 py-2 text-sm text-zinc-400 hover:text-zinc-200 transition-colors">취소</button>
              <button
                onClick={() => { if (pts !== "") onConfirm("adjustPoints", Number(pts)); }}
                className="px-4 py-2 text-sm font-medium rounded-lg bg-sky-600 hover:bg-sky-500 text-white transition-colors"
              >
                적용
              </button>
            </div>
          </>
        )}
        {state.type === "role" && (
          <>
            <h3 className="text-base font-semibold mb-1 text-zinc-100">역할 변경</h3>
            <p className="text-sm text-zinc-400 mb-6">
              <span className="text-zinc-200 font-medium">{u.username}</span>의 역할을{" "}
              <span className="font-semibold">{u.role === "admin" ? "user" : "admin"}</span>으로 변경하시겠습니까?
            </p>
            <div className="flex gap-3 justify-end">
              <button onClick={onClose} className="px-4 py-2 text-sm text-zinc-400 hover:text-zinc-200 transition-colors">취소</button>
              <button
                onClick={() => onConfirm("setRole", u.role === "admin" ? "user" : "admin")}
                className="px-4 py-2 text-sm font-medium rounded-lg bg-violet-600 hover:bg-violet-500 text-white transition-colors"
              >
                변경
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState<ModalState>({ type: null, user: null });

  const load = useCallback(() => {
    setLoading(true);
    fetch(`/api/admin/users?search=${encodeURIComponent(query)}&page=${page}`)
      .then((r) => r.json())
      .then((data) => {
        setUsers(data.users ?? []);
        setTotal(data.total ?? 0);
      })
      .finally(() => setLoading(false));
  }, [query, page]);

  useEffect(() => { load(); }, [load]);

  const handleConfirm = async (act: string, value?: string | number) => {
    if (!modal.user) return;
    setModal({ type: null, user: null });
    await fetch(`/api/admin/users/${modal.user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: act, value }),
    });
    load();
  };

  const totalPages = Math.ceil(total / 20);

  return (
    <>
      <Modal state={modal} onClose={() => setModal({ type: null, user: null })} onConfirm={handleConfirm} />

      <div>
        {/* 헤더 */}
        <div className="mb-6">
          <h1 className="text-xl font-semibold text-zinc-100">유저 관리</h1>
          <p className="text-sm text-zinc-500 mt-1">총 <span className="text-zinc-300 font-medium">{total.toLocaleString()}</span>명</p>
        </div>

        {/* 검색 */}
        <div className="flex gap-2 mb-5">
          <div className="relative flex-1">
            <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500">
              <circle cx="11" cy="11" r="8" /><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35" />
            </svg>
            <input
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg pl-10 pr-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 outline-none focus:border-zinc-600 transition-colors"
              placeholder="닉네임, 이메일, 실명으로 검색"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { setQuery(search); setPage(1); } }}
            />
          </div>
          <button
            onClick={() => { setQuery(search); setPage(1); }}
            className="px-4 py-2.5 bg-sky-500 hover:bg-sky-400 text-white text-sm font-medium rounded-lg transition-colors"
          >
            검색
          </button>
        </div>

        {/* 테이블 */}
        <div className="rounded-xl border border-zinc-800/60 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-zinc-900/80 border-b border-zinc-800/60">
                <th className="px-4 py-3 text-left text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">유저</th>
                <th className="px-4 py-3 text-left text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">이메일</th>
                <th className="px-4 py-3 text-left text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">포인트</th>
                <th className="px-4 py-3 text-left text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">배틀</th>
                <th className="px-4 py-3 text-left text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">역할</th>
                <th className="px-4 py-3 text-left text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">상태</th>
                <th className="px-4 py-3 text-left text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">가입일</th>
                <th className="px-4 py-3 text-left text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">액션</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/40 bg-[#09090b]">
              {loading ? (
                <TableSkeleton />
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-16 text-center">
                    <div className="flex flex-col items-center gap-2 text-zinc-600">
                      <svg width="32" height="32" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a4 4 0 00-5-3.87M9 20H4v-2a4 4 0 015-3.87m6-4.13a4 4 0 11-8 0 4 4 0 018 0zm6 0a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      <p className="text-sm">유저가 없습니다</p>
                    </div>
                  </td>
                </tr>
              ) : users.map((u) => (
                <tr key={u.id} className="hover:bg-zinc-900/40 transition-colors group">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <UserInitial username={u.username} />
                      <div>
                        <p className="font-medium text-zinc-100">{u.username}</p>
                        <p className="text-xs text-zinc-600">{u.real_name}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-zinc-500 text-xs">{u.email}</td>
                  <td className="px-4 py-3.5">
                    <span className="text-amber-400 font-semibold tabular-nums">{u.total_points.toLocaleString()}</span>
                    <span className="text-zinc-600 text-xs ml-1">pt</span>
                  </td>
                  <td className="px-4 py-3.5 text-zinc-300 tabular-nums">{u.total_battles}</td>
                  <td className="px-4 py-3.5"><RoleBadge role={u.role} /></td>
                  <td className="px-4 py-3.5"><StatusBadge isBanned={u.is_banned} isActive={u.is_active} /></td>
                  <td className="px-4 py-3.5 text-zinc-600 text-xs tabular-nums">{u.created_at}</td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => setModal({ type: "ban", user: u })}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                          u.is_banned
                            ? "bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20"
                            : "bg-red-500/10 text-red-400 hover:bg-red-500/20"
                        }`}
                      >
                        {u.is_banned ? "밴해제" : "밴"}
                      </button>
                      <button
                        onClick={() => setModal({ type: "points", user: u })}
                        className="px-2.5 py-1 rounded-md text-xs font-medium bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 transition-colors"
                      >
                        포인트
                      </button>
                      <button
                        onClick={() => setModal({ type: "role", user: u })}
                        className="px-2.5 py-1 rounded-md text-xs font-medium bg-violet-500/10 text-violet-400 hover:bg-violet-500/20 transition-colors"
                      >
                        역할
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 페이지네이션 */}
        <div className="flex items-center justify-between mt-4">
          <span className="text-sm text-zinc-600">
            {((page - 1) * 20) + 1}–{Math.min(page * 20, total)} / {total.toLocaleString()}명
          </span>
          <div className="flex items-center gap-1">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1.5 text-sm bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-lg text-zinc-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              이전
            </button>
            <span className="px-4 py-1.5 text-sm text-zinc-400">{page} / {totalPages || 1}</span>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 text-sm bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-lg text-zinc-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              다음
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
