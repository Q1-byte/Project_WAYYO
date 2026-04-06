import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import pool from "@/lib/db/client";
import type { RowDataPacket } from "mysql2";

const VALID_CATEGORIES = ["free", "battle_share", "tips", "notice"] as const;

interface PostRow extends RowDataPacket {
  id: string;
  category: string;
  title: string;
  content: string;
  view_count: number;
  is_pinned: boolean;
  created_at: string;
  username: string;
  avatar_url: string | null;
  battle_id: string | null;
  user_role: string;
}

interface CountRow extends RowDataPacket { total: number; }

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category") ?? "free";
  const page = parseInt(searchParams.get("page") ?? "1", 10);
  const limit = 20;
  const offset = (page - 1) * limit;

  const conn = await pool.getConnection();
  try {
    const isAll = category === "all";
    const [rows] = await conn.execute<PostRow[]>(
      `SELECT p.id, p.category, p.title, p.view_count, p.is_pinned, p.battle_id,
              DATE_FORMAT(p.created_at, '%Y-%m-%d %H:%i') AS created_at,
              u.username, u.avatar_url, u.role AS user_role
       FROM posts p
       JOIN users u ON u.id = p.user_id
       ${isAll ? "" : "WHERE p.category = ?"}
       ORDER BY p.is_pinned DESC, p.created_at DESC
       LIMIT ${limit} OFFSET ${offset}`,
      isAll ? [] : [category]
    );
    const [countRows] = await conn.execute<CountRow[]>(
      isAll
        ? "SELECT COUNT(*) AS total FROM posts"
        : "SELECT COUNT(*) AS total FROM posts WHERE category = ?",
      isAll ? [] : [category]
    );
    return NextResponse.json({ posts: rows, total: countRows[0].total, page, limit });
  } finally {
    conn.release();
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { category, title, content, battle_id } = await req.json();

  if (!VALID_CATEGORIES.includes(category)) {
    return NextResponse.json({ error: "올바른 카테고리를 선택해주세요." }, { status: 400 });
  }
  if (!title?.trim() || !content?.trim()) {
    return NextResponse.json({ error: "제목과 내용을 입력해주세요." }, { status: 400 });
  }

  const conn = await pool.getConnection();
  try {
    const [userRows] = await conn.execute<RowDataPacket[]>(
      "SELECT id, role FROM users WHERE email = ?",
      [session.user.email]
    );
    const user = (userRows as { id: string; role: string }[])[0];
    if (!user) return NextResponse.json({ error: "유저를 찾을 수 없습니다." }, { status: 404 });

    // 공지는 어드민만
    if (category === "notice" && user.role !== "admin") {
      return NextResponse.json({ error: "공지는 관리자만 작성할 수 있습니다." }, { status: 403 });
    }

    await conn.execute(
      `INSERT INTO posts (id, user_id, category, title, content, battle_id)
       VALUES (UUID(), ?, ?, ?, ?, ?)`,
      [user.id, category, title.trim(), content.trim(), battle_id ?? null]
    );

    // 삽입된 UUID 조회
    const [newPost] = await conn.execute<RowDataPacket[]>(
      "SELECT id FROM posts WHERE user_id = ? ORDER BY created_at DESC LIMIT 1",
      [user.id]
    );
    return NextResponse.json({ ok: true, id: (newPost as { id: string }[])[0]?.id });
  } finally {
    conn.release();
  }
}
