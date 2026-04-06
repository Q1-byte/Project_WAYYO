import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import pool from "@/lib/db/client";
import type { RowDataPacket } from "mysql2";

interface UserRow extends RowDataPacket {
  username: string;
  avatar_url: string;
  total_points: number;
  rank_tier: string;
  win_count: number;
  loss_count: number;
  draw_count: number;
  total_battles: number;
  win_streak: number;
  max_win_streak: number;
  created_at: string;
}

interface BattleRow extends RowDataPacket {
  topic: string;
  winner: string;
  user_score: number;
  ai_score: number;
  points_earned: number;
  ai_character: string;
  rounds_total: number;
  created_at: string;
}

interface BadgeRow extends RowDataPacket {
  badge_key: string;
  name: string;
  description: string;
  icon_url: string;
  is_unlocked: number;
}

interface CountRow extends RowDataPacket { total: number; }

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10));
  const limit = 5;
  const offset = (page - 1) * limit;

  const conn = await pool.getConnection();
  try {
    const [userRows] = await conn.execute<UserRow[]>(
      `SELECT username, avatar_url, total_points, rank_tier,
              win_count, loss_count, draw_count, total_battles,
              win_streak, max_win_streak, created_at
       FROM users WHERE email = ?`,
      [session.user.email]
    );

    if (!userRows[0]) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const [battles] = await conn.execute<BattleRow[]>(
      `SELECT b.topic, b.winner, b.user_score, b.ai_score,
              b.points_earned, b.ai_character, b.rounds_total, b.created_at
       FROM battles b
       JOIN users u ON b.user_id = u.id
       WHERE u.email = ?
       ORDER BY b.created_at DESC
       LIMIT ${limit} OFFSET ${offset}`,
      [session.user.email]
    );

    const [countRows] = await conn.execute<CountRow[]>(
      `SELECT COUNT(*) AS total FROM battles b JOIN users u ON b.user_id = u.id WHERE u.email = ?`,
      [session.user.email]
    );
    const totalBattles = countRows[0]?.total ?? 0;

    const [badges] = await conn.execute<BadgeRow[]>(
      `SELECT bg.badge_key, bg.name, bg.description, bg.icon_url,
              (ul.id IS NOT NULL) AS is_unlocked
       FROM badges bg
       LEFT JOIN unlocks ul ON ul.item_key = bg.badge_key
         AND ul.item_type = 'badge'
         AND ul.user_id = (SELECT id FROM users WHERE email = ?)
       ORDER BY is_unlocked DESC, bg.created_at ASC`,
      [session.user.email]
    );

    return NextResponse.json({ user: userRows[0], battles, badges, totalBattles, page, limit });
  } finally {
    conn.release();
  }
}
