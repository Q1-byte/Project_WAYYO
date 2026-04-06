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
  const body = await req.json();
  const { action, value } = body as {
    action: "ban" | "unban" | "setRole" | "adjustPoints";
    value?: string | number;
  };

  const conn = await pool.getConnection();
  try {
    if (action === "ban") {
      await conn.execute(
        "UPDATE users SET is_banned = TRUE, is_active = FALSE WHERE id = ?",
        [id]
      );
    } else if (action === "unban") {
      await conn.execute(
        "UPDATE users SET is_banned = FALSE, is_active = TRUE WHERE id = ?",
        [id]
      );
    } else if (action === "setRole") {
      if (value !== "user" && value !== "admin") {
        return NextResponse.json({ error: "Invalid role" }, { status: 400 });
      }
      await conn.execute("UPDATE users SET role = ? WHERE id = ?", [value, id]);
    } else if (action === "adjustPoints") {
      const pts = Number(value);
      if (isNaN(pts)) {
        return NextResponse.json({ error: "Invalid points" }, { status: 400 });
      }
      await conn.execute(
        "UPDATE users SET total_points = GREATEST(0, total_points + ?) WHERE id = ?",
        [pts, id]
      );
    } else {
      return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } finally {
    conn.release();
  }
}
