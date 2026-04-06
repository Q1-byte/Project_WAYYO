import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import pool from "@/lib/db/client";
import type { RowDataPacket } from "mysql2";

interface UserRow extends RowDataPacket {
  username: string;
  phone: string;
  bio: string;
  email: string;
  real_name: string;
  avatar_url: string;
}

// GET: 현재 유저 정보 조회
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute<UserRow[]>(
      `SELECT username, phone, bio, email, real_name, avatar_url FROM users WHERE email = ?`,
      [session.user.email]
    );
    if (!rows[0]) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(rows[0]);
  } finally {
    conn.release();
  }
}

// PATCH: 유저 정보 수정
export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { username, phone, bio, avatarUrl } = await req.json();

  if (!username?.trim()) {
    return NextResponse.json({ error: "닉네임을 입력해주세요." }, { status: 400 });
  }
  if (username.trim().length > 20) {
    return NextResponse.json({ error: "닉네임은 최대 20자입니다." }, { status: 400 });
  }

  const conn = await pool.getConnection();
  try {
    // 닉네임 중복 체크 (본인 제외)
    const [dup] = await conn.execute<RowDataPacket[]>(
      `SELECT id FROM users WHERE username = ? AND email != ?`,
      [username.trim(), session.user.email]
    );
    if (dup.length > 0) {
      return NextResponse.json({ error: "이미 사용 중인 닉네임입니다." }, { status: 409 });
    }

    await conn.execute(
      `UPDATE users SET username = ?, phone = ?, bio = ?, avatar_url = ?, updated_at = NOW() WHERE email = ?`,
      [username.trim(), phone?.trim() ?? "", bio?.trim() ?? "", avatarUrl ?? "", session.user.email]
    );

    return NextResponse.json({ success: true });
  } finally {
    conn.release();
  }
}

// DELETE: 회원 탈퇴 (모든 데이터 영구 삭제)
export async function DELETE() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute<RowDataPacket[]>(
      "SELECT id FROM users WHERE email = ?",
      [session.user.email]
    );
    const userId = (rows as { id: string }[])[0]?.id;
    if (!userId) return NextResponse.json({ error: "유저를 찾을 수 없습니다." }, { status: 404 });

    await conn.beginTransaction();

    // FK 참조 순서대로 삭제
    await conn.execute("DELETE FROM user_insights    WHERE user_id = ?", [userId]);
    await conn.execute("DELETE FROM notifications    WHERE user_id = ?", [userId]);
    await conn.execute("DELETE FROM point_history    WHERE user_id = ?", [userId]);
    await conn.execute("DELETE FROM leaderboard_weekly WHERE user_id = ?", [userId]);
    await conn.execute("DELETE FROM unlocks          WHERE user_id = ?", [userId]);
    await conn.execute("DELETE FROM reports          WHERE reporter_id = ?", [userId]);
    await conn.execute("DELETE FROM battles          WHERE user_id = ?", [userId]);
    await conn.execute("DELETE FROM users            WHERE id = ?", [userId]);

    await conn.commit();
    return NextResponse.json({ ok: true });
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}
