import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import pool from "@/lib/db/client";
import type { RowDataPacket } from "mysql2";

interface StatRow extends RowDataPacket {
  total_users: number;
  active_users: number;
  total_battles: number;
  today_battles: number;
  today_new_users: number;
  pending_reports: number;
  total_badges: number;
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if ((session?.user as { role?: string })?.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute<StatRow[]>(`
      SELECT
        (SELECT COUNT(*) FROM users) AS total_users,
        (SELECT COUNT(*) FROM users WHERE is_active = TRUE) AS active_users,
        (SELECT SUM(total_battles) FROM users) AS total_battles,
        (SELECT COUNT(*) FROM battles WHERE DATE(created_at) = CURDATE()) AS today_battles,
        (SELECT COUNT(*) FROM users WHERE DATE(created_at) = CURDATE()) AS today_new_users,
        (SELECT COUNT(*) FROM reports WHERE status = 'pending') AS pending_reports,
        (SELECT COUNT(*) FROM badges) AS total_badges
    `);

    return NextResponse.json(rows[0]);
  } finally {
    conn.release();
  }
}
