import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import pool from "@/lib/db/client";
import type { RowDataPacket } from "mysql2";

interface BattleRow extends RowDataPacket {
  id: string;
  topic: string;
  ai_character: string;
  winner: string;
  user_score: number;
  ai_score: number;
  rounds_played: number;
  judge_report: string;
  battle_log: string;
  ended_at: string;
  username: string;
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if ((session?.user as { role?: string })?.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute<BattleRow[]>(
      `SELECT b.id, b.topic, b.ai_character, b.winner, b.user_score, b.ai_score,
              b.rounds_played, b.judge_report, b.battle_log,
              DATE_FORMAT(b.ended_at, '%Y-%m-%d %H:%i') AS ended_at,
              u.username
       FROM battles b
       JOIN users u ON u.id = b.user_id
       WHERE b.id = ?`,
      [id]
    );
    if (!rows.length) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const row = rows[0];
    return NextResponse.json({
      ...row,
      battle_log: JSON.parse(row.battle_log ?? "[]"),
    });
  } finally {
    conn.release();
  }
}
