import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import pool from "@/lib/db/client";
import type { RowDataPacket } from "mysql2";

const VALID_REASONS = ["ai_quality", "bug", "offensive", "other"] as const;

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { reason, description, battle_id } = await req.json();

  if (!reason || !VALID_REASONS.includes(reason)) {
    return NextResponse.json({ error: "올바른 신고 사유를 선택해주세요." }, { status: 400 });
  }
  if (!description?.trim()) {
    return NextResponse.json({ error: "신고 내용을 입력해주세요." }, { status: 400 });
  }

  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute<RowDataPacket[]>(
      "SELECT id FROM users WHERE email = ?",
      [session.user.email]
    );
    const userId = (rows as { id: string }[])[0]?.id;
    if (!userId) return NextResponse.json({ error: "유저 정보를 찾을 수 없습니다." }, { status: 404 });

    await conn.execute(
      `INSERT INTO reports (id, reporter_id, reported_battle_id, reason, description, status, created_at)
       VALUES (UUID(), ?, ?, ?, ?, 'pending', NOW())`,
      [userId, battle_id ?? null, reason, description.trim()]
    );

    return NextResponse.json({ ok: true });
  } finally {
    conn.release();
  }
}
