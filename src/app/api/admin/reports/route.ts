import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import pool from "@/lib/db/client";
import type { RowDataPacket } from "mysql2";

interface ReportRow extends RowDataPacket {
  id: string;
  reporter_username: string;
  reported_battle_id: string | null;
  reason: string;
  description: string;
  status: string;
  created_at: string;
  resolved_at: string | null;
}

interface CountRow extends RowDataPacket { total: number; }

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if ((session?.user as { role?: string })?.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") ?? "pending";
  const page = parseInt(searchParams.get("page") ?? "1", 10);
  const limit = 20;
  const offset = (page - 1) * limit;

  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute<ReportRow[]>(
      `SELECT r.id,
              u.username AS reporter_username,
              r.reported_battle_id,
              r.reason,
              r.description,
              r.status,
              DATE_FORMAT(r.created_at, '%Y-%m-%d %H:%i') AS created_at,
              DATE_FORMAT(r.resolved_at, '%Y-%m-%d %H:%i') AS resolved_at
       FROM reports r
       JOIN users u ON u.id = r.reporter_id
       WHERE r.status = ?
       ORDER BY r.created_at DESC
       LIMIT ${limit} OFFSET ${offset}`,
      [status]
    );

    const [countRows] = await conn.execute<CountRow[]>(
      "SELECT COUNT(*) AS total FROM reports WHERE status = ?",
      [status]
    );

    return NextResponse.json({ reports: rows, total: countRows[0].total, page, limit });
  } finally {
    conn.release();
  }
}
