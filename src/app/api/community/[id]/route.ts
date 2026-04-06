import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import pool from "@/lib/db/client";
import type { RowDataPacket, ResultSetHeader } from "mysql2";

interface PostRow extends RowDataPacket {
  id: string;
  category: string;
  title: string;
  content: string;
  view_count: number;
  is_pinned: boolean;
  battle_id: string | null;
  created_at: string;
  username: string;
  avatar_url: string | null;
  user_id: string;
  user_role: string;
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  const conn = await pool.getConnection();
  try {
    // 로그인 유저만 조회수 집계, 유저당 1회만
    if (session?.user?.email) {
      const [userRows] = await conn.execute<RowDataPacket[]>(
        "SELECT id FROM users WHERE email = ?",
        [session.user.email]
      );
      const userId = (userRows as { id: string }[])[0]?.id;
      if (userId) {
        const [result] = await conn.execute<ResultSetHeader>(
          "INSERT IGNORE INTO post_views (post_id, user_id) VALUES (?, ?)",
          [id, userId]
        );
        // affectedRows = 1 이면 첫 조회 → view_count 증가
        if (result.affectedRows > 0) {
          await conn.execute("UPDATE posts SET view_count = view_count + 1 WHERE id = ?", [id]);
        }
      }
    }
    const [rows] = await conn.execute<PostRow[]>(
      `SELECT p.id, p.category, p.title, p.content, p.view_count, p.is_pinned,
              p.battle_id, p.user_id,
              DATE_FORMAT(p.created_at, '%Y-%m-%d %H:%i') AS created_at,
              u.username, u.avatar_url, u.role AS user_role
       FROM posts p
       JOIN users u ON u.id = p.user_id
       WHERE p.id = ?`,
      [id]
    );
    if (!rows.length) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(rows[0]);
  } finally {
    conn.release();
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const conn = await pool.getConnection();
  try {
    const [userRows] = await conn.execute<RowDataPacket[]>(
      "SELECT role FROM users WHERE email = ?",
      [session.user.email]
    );
    const user = (userRows as { role: string }[])[0];
    if (!user || user.role !== "admin") {
      return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });
    }

    const { is_pinned } = await req.json();
    await conn.execute("UPDATE posts SET is_pinned = ? WHERE id = ?", [is_pinned, id]);
    return NextResponse.json({ ok: true, is_pinned });
  } finally {
    conn.release();
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const conn = await pool.getConnection();
  try {
    const [userRows] = await conn.execute<RowDataPacket[]>(
      "SELECT id, role FROM users WHERE email = ?",
      [session.user.email]
    );
    const user = (userRows as { id: string; role: string }[])[0];
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const [postRows] = await conn.execute<RowDataPacket[]>(
      "SELECT user_id FROM posts WHERE id = ?",
      [id]
    );
    const post = (postRows as { user_id: string }[])[0];
    if (!post) return NextResponse.json({ error: "Not found" }, { status: 404 });

    if (post.user_id !== user.id && user.role !== "admin") {
      return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });
    }

    await conn.execute("DELETE FROM posts WHERE id = ?", [id]);
    return NextResponse.json({ ok: true });
  } finally {
    conn.release();
  }
}
