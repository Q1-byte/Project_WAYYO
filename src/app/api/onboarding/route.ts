import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import pool from "@/lib/db/client";
import type { RowDataPacket } from "mysql2";

interface CountRow extends RowDataPacket { cnt: number; }

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const username = new URL(req.url).searchParams.get("username")?.trim() ?? "";
  if (!username) {
    return NextResponse.json({ error: "닉네임을 입력해주세요." }, { status: 400 });
  }
  if (/\s/.test(username)) {
    return NextResponse.json({ error: "띄어쓰기는 사용할 수 없어요." }, { status: 400 });
  }

  const conn = await pool.getConnection();
  try {
    const [dup] = await conn.execute<CountRow[]>(
      "SELECT COUNT(*) as cnt FROM users WHERE username = ? AND email != ?",
      [username, session.user.email]
    );
    if (dup[0].cnt > 0) {
      return NextResponse.json({ available: false, message: "이미 사용 중인 닉네임이에요." });
    }
    return NextResponse.json({ available: true, message: "사용 가능한 닉네임이에요." });
  } finally {
    conn.release();
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { username, phone, avatarUrl, termsAgreed, privacyAgreed, marketingAgreed } = await req.json();

  if (!username?.trim() || !phone?.trim() || !termsAgreed || !privacyAgreed) {
    return NextResponse.json({ error: "필수 항목을 모두 입력해주세요." }, { status: 400 });
  }

  const conn = await pool.getConnection();
  try {
    // 닉네임 중복 체크
    const [dup] = await conn.execute<CountRow[]>(
      "SELECT COUNT(*) as cnt FROM users WHERE username = ? AND email != ?",
      [username.trim(), session.user.email]
    );
    if (dup[0].cnt > 0) {
      return NextResponse.json({ error: "이미 사용 중인 닉네임이에요." }, { status: 409 });
    }

    const now = new Date();
    await conn.execute(
      `UPDATE users SET
        username = ?,
        phone = ?,
        avatar_url = ?,
        terms_agreed = TRUE,
        terms_agreed_at = ?,
        privacy_agreed = TRUE,
        privacy_agreed_at = ?,
        marketing_agreed = ?,
        marketing_agreed_at = ?,
        onboarding_done = TRUE
      WHERE email = ?`,
      [
        username.trim(),
        phone.trim(),
        avatarUrl ?? null,
        now,
        now,
        marketingAgreed ? 1 : 0,
        marketingAgreed ? now : null,
        session.user.email,
      ]
    );

    return NextResponse.json({ ok: true });
  } finally {
    conn.release();
  }
}
