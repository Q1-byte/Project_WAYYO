import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import pool from "@/lib/db/client";
import type { RowDataPacket } from "mysql2";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if ((session?.user as { role?: string })?.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const { status, resolution_note } = await req.json();

  if (status !== "resolved" && status !== "dismissed") {
    return NextResponse.json({ error: "status는 resolved 또는 dismissed 여야 합니다." }, { status: 400 });
  }

  const conn = await pool.getConnection();
  try {
    const email = session?.user?.email ?? null;
    const adminId = email
      ? ((await conn.execute<RowDataPacket[]>("SELECT id FROM users WHERE email = ?", [email]))[0] as { id: string }[])[0]?.id ?? null
      : null;

    await conn.execute(
      `UPDATE reports
       SET status = ?, resolved_by = ?, resolved_at = NOW(), resolution_note = ?
       WHERE id = ?`,
      [status, adminId, resolution_note?.trim() ?? null, id]
    );
    return NextResponse.json({ ok: true });
  } finally {
    conn.release();
  }
}
