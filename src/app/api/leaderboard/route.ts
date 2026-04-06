import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import pool from "@/lib/db/client";
import type { RowDataPacket } from "mysql2";

interface LeaderRow extends RowDataPacket {
  username: string;
  avatar_url: string;
  total_points: number;
  rank_tier: string;
  win_count: number;
  loss_count: number;
  total_battles: number;
  badge_icons: string | null;
}

interface MyRankRow extends RowDataPacket {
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
  rank_position: number;
  badge_icons: string | null;
}

export async function GET() {
  const session = await getServerSession(authOptions);
  const conn = await pool.getConnection();
  try {
    const [total] = await conn.execute<LeaderRow[]>(
      `SELECT u.username, u.avatar_url, u.total_points, u.rank_tier, u.win_count, u.loss_count, u.total_battles,
              GROUP_CONCAT(b.icon_url ORDER BY ul.unlocked_at ASC SEPARATOR ',') AS badge_icons
       FROM users u
       LEFT JOIN unlocks ul ON ul.user_id = u.id AND ul.item_type = 'badge'
       LEFT JOIN badges b ON b.badge_key = ul.item_key
       WHERE u.is_active = TRUE AND u.total_battles > 0
       GROUP BY u.id, u.username, u.avatar_url, u.total_points, u.rank_tier, u.win_count, u.loss_count, u.total_battles
       ORDER BY u.total_points DESC
       LIMIT 50`
    );

    const [weekly] = await conn.execute<LeaderRow[]>(
      `SELECT u.username, u.avatar_url, u.rank_tier,
              COALESCE(w.total_points, 0) AS total_points,
              COALESCE(w.win_count, 0) AS win_count,
              COALESCE(w.total_battles - w.win_count, 0) AS loss_count,
              COALESCE(w.total_battles, 0) AS total_battles,
              GROUP_CONCAT(b.icon_url ORDER BY ul.unlocked_at ASC SEPARATOR ',') AS badge_icons
       FROM users u
       LEFT JOIN (
         SELECT user_id,
                SUM(weekly_points) AS total_points,
                SUM(weekly_wins)   AS win_count,
                SUM(weekly_battles) AS total_battles
         FROM leaderboard_weekly
         WHERE week_start >= DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) DAY)
         GROUP BY user_id
       ) w ON w.user_id = u.id
       LEFT JOIN unlocks ul ON ul.user_id = u.id AND ul.item_type = 'badge'
       LEFT JOIN badges b ON b.badge_key = ul.item_key
       WHERE u.is_active = TRUE
       GROUP BY u.id, u.username, u.avatar_url, u.rank_tier
       HAVING total_points > 0
       ORDER BY total_points DESC
       LIMIT 50`
    );

    let myRank = null;
    if (session?.user?.email) {
      const [myRows] = await conn.execute<MyRankRow[]>(
        `SELECT u.username, u.avatar_url, u.total_points, u.rank_tier,
                u.win_count, u.loss_count, u.draw_count, u.total_battles,
                u.win_streak, u.max_win_streak,
                (SELECT COUNT(*) + 1 FROM users u2
                 WHERE u2.total_points > u.total_points AND u2.is_active = TRUE AND u2.total_battles > 0) AS rank_position,
                GROUP_CONCAT(b.icon_url ORDER BY ul.unlocked_at ASC SEPARATOR ',') AS badge_icons
         FROM users u
         LEFT JOIN unlocks ul ON ul.user_id = u.id AND ul.item_type = 'badge'
         LEFT JOIN badges b ON b.badge_key = ul.item_key
         WHERE u.email = ?
         GROUP BY u.id`,
        [session.user.email]
      );
      myRank = myRows[0] ?? null;
    }

    return NextResponse.json({ total, weekly, myRank });
  } finally {
    conn.release();
  }
}
