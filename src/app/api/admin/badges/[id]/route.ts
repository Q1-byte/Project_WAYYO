import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import pool from "@/lib/db/client";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if ((session?.user as { role?: string })?.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const { name, description, icon_url, condition_type, condition_value } = await req.json();

  const conn = await pool.getConnection();
  try {
    await conn.execute(
      `UPDATE badges SET
        name = COALESCE(?, name),
        description = COALESCE(?, description),
        icon_url = COALESCE(?, icon_url),
        condition_type = COALESCE(?, condition_type),
        condition_value = COALESCE(?, condition_value)
       WHERE id = ?`,
      [name, description, icon_url, condition_type, condition_value, id]
    );
    return NextResponse.json({ ok: true });
  } finally {
    conn.release();
  }
}

export async function DELETE(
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
    await conn.execute("DELETE FROM badges WHERE id = ?", [id]);
    return NextResponse.json({ ok: true });
  } finally {
    conn.release();
  }
}
