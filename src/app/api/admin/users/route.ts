import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import pool from "@/lib/db/client";
import type { RowDataPacket } from "mysql2";

interface UserRow extends RowDataPacket {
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

interface CountRow extends RowDataPacket { total: number; }

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if ((session?.user as { role?: string })?.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search") ?? "";
  const page = parseInt(searchParams.get("page") ?? "1", 10);
  const limit = 20;
  const offset = (page - 1) * limit;

  const conn = await pool.getConnection();
  try {
    const searchLike = `%${search}%`;
    const [rows] = await conn.execute<UserRow[]>(
      `SELECT id, email, username, real_name, total_points, rank_tier,
              win_count, loss_count, total_battles, role, is_active, is_banned,
              DATE_FORMAT(created_at, '%Y-%m-%d %H:%i') AS created_at
       FROM users
       WHERE username LIKE ? OR email LIKE ? OR real_name LIKE ?
       ORDER BY created_at DESC
       LIMIT ${limit} OFFSET ${offset}`,
      [searchLike, searchLike, searchLike]
    );

    const [countRows] = await conn.execute<CountRow[]>(
      "SELECT COUNT(*) AS total FROM users WHERE username LIKE ? OR email LIKE ? OR real_name LIKE ?",
      [searchLike, searchLike, searchLike]
    );

    return NextResponse.json({ users: rows, total: countRows[0].total, page, limit });
  } finally {
    conn.release();
  }
}
