import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import pool from "@/lib/db/client";
import type { RowDataPacket } from "mysql2";

interface BadgeRow extends RowDataPacket {
  id: number;
  badge_key: string;
  name: string;
  description: string;
  icon_url: string;
  condition_type: string;
  condition_value: number;
  created_at: string;
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if ((session?.user as { role?: string })?.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const conn = await pool.getConnection();
  try {
    const [badges] = await conn.execute<BadgeRow[]>(
      "SELECT * FROM badges ORDER BY created_at DESC"
    );
    return NextResponse.json({ badges });
  } finally {
    conn.release();
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if ((session?.user as { role?: string })?.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { badge_key, name, description, icon_url, condition_type, condition_value } =
    await req.json();

  if (!badge_key || !name) {
    return NextResponse.json({ error: "badge_key와 name은 필수입니다." }, { status: 400 });
  }

  const conn = await pool.getConnection();
  try {
    await conn.execute(
      `INSERT INTO badges (badge_key, name, description, icon_url, condition_type, condition_value)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [badge_key, name, description ?? "", icon_url ?? "", condition_type ?? "manual", condition_value ?? 0]
    );
    return NextResponse.json({ ok: true }, { status: 201 });
  } finally {
    conn.release();
  }
}
