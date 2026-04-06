import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import pool from "@/lib/db/client";
import type { RowDataPacket } from "mysql2";

interface CountRow extends RowDataPacket { cnt: number; }

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if ((session?.user as { role?: string })?.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { userId, badgeKey } = await req.json();
  if (!userId || !badgeKey) {
    return NextResponse.json({ error: "userId와 badgeKey는 필수입니다." }, { status: 400 });
  }

  const conn = await pool.getConnection();
  try {
    // 이미 지급됐는지 체크
    const [dup] = await conn.execute<CountRow[]>(
      "SELECT COUNT(*) AS cnt FROM unlocks WHERE user_id = ? AND item_type = 'badge' AND item_key = ?",
      [userId, badgeKey]
    );
    if (dup[0].cnt > 0) {
      return NextResponse.json({ error: "이미 지급된 배지입니다." }, { status: 409 });
    }

    await conn.execute(
      "INSERT INTO unlocks (user_id, item_type, item_key) VALUES (?, 'badge', ?)",
      [userId, badgeKey]
    );
    return NextResponse.json({ ok: true });
  } finally {
    conn.release();
  }
}
