import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import pool from "@/lib/db/client";
import type { RowDataPacket } from "mysql2";

// 포인트만으로 해금
const UNLOCK_COSTS: Record<string, number> = {
  chadongwi:  500,
  seojian:    1500,
  dogyeongja: 3000,
};

// 뱃지 조건 + 포인트로 해금
const BADGE_REQUIRED_UNLOCKS: Record<string, { badges: string[]; cost: number }> = {
  yunjz: { badges: ["ten_wins", "maenggeumyeon_killer"], cost: 2000 },
};

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute<RowDataPacket[]>(
      `SELECT u.id, u.total_points,
              (SELECT GROUP_CONCAT(item_key) FROM unlocks
               WHERE user_id = u.id AND item_type = 'character') AS unlocked_chars,
              (SELECT GROUP_CONCAT(item_key) FROM unlocks
               WHERE user_id = u.id AND item_type = 'badge') AS unlocked_badges
       FROM users u WHERE u.email = ?`,
      [session.user.email]
    );
    const row = rows[0] as {
      id: string;
      total_points: number;
      unlocked_chars: string | null;
      unlocked_badges: string | null;
    };
    const unlockedChars: string[] = row.unlocked_chars ? row.unlocked_chars.split(",") : [];
    const unlockedBadges: string[] = row.unlocked_badges ? row.unlocked_badges.split(",") : [];

    return NextResponse.json({
      totalPoints: row.total_points,
      unlockedChars,
      unlockedBadges,
    });
  } finally {
    conn.release();
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { characterId } = await req.json();

  const isBadgeRequired = !!BADGE_REQUIRED_UNLOCKS[characterId];
  const isPointOnly = !!UNLOCK_COSTS[characterId];

  if (!isBadgeRequired && !isPointOnly) {
    return NextResponse.json({ error: "해금 불가한 캐릭터입니다." }, { status: 400 });
  }

  const conn = await pool.getConnection();
  try {
    const [userRows] = await conn.execute<RowDataPacket[]>(
      `SELECT u.id, u.total_points,
              (SELECT GROUP_CONCAT(item_key) FROM unlocks
               WHERE user_id = u.id AND item_type = 'badge') AS unlocked_badges
       FROM users u WHERE u.email = ?`,
      [session.user.email]
    );
    const user = (userRows as { id: string; total_points: number; unlocked_badges: string | null }[])[0];
    if (!user) return NextResponse.json({ error: "유저를 찾을 수 없습니다." }, { status: 404 });

    const userBadges = new Set(user.unlocked_badges ? user.unlocked_badges.split(",") : []);

    // 뱃지 조건 체크
    if (isBadgeRequired) {
      const { badges, cost } = BADGE_REQUIRED_UNLOCKS[characterId];
      const missingBadges = badges.filter(b => !userBadges.has(b));
      if (missingBadges.length > 0) {
        return NextResponse.json({ error: "필요한 뱃지가 없습니다.", missingBadges }, { status: 400 });
      }
      if (user.total_points < cost) {
        return NextResponse.json({ error: `포인트가 부족합니다. (필요: ${cost}pt)` }, { status: 400 });
      }

      const [existing] = await conn.execute<RowDataPacket[]>(
        "SELECT id FROM unlocks WHERE user_id = ? AND item_type = 'character' AND item_key = ?",
        [user.id, characterId]
      );
      if ((existing as unknown[]).length > 0) {
        return NextResponse.json({ error: "이미 해금된 캐릭터입니다." }, { status: 400 });
      }

      await conn.execute("UPDATE users SET total_points = total_points - ? WHERE id = ?", [cost, user.id]);
      await conn.execute("INSERT INTO unlocks (user_id, item_type, item_key) VALUES (?, 'character', ?)", [user.id, characterId]);
      return NextResponse.json({ ok: true, remainingPoints: user.total_points - cost });
    }

    // 포인트만으로 해금
    const cost = UNLOCK_COSTS[characterId];
    if (user.total_points < cost) {
      return NextResponse.json({ error: `포인트가 부족합니다. (필요: ${cost}pt)` }, { status: 400 });
    }

    const [existing] = await conn.execute<RowDataPacket[]>(
      "SELECT id FROM unlocks WHERE user_id = ? AND item_type = 'character' AND item_key = ?",
      [user.id, characterId]
    );
    if ((existing as unknown[]).length > 0) {
      return NextResponse.json({ error: "이미 해금된 캐릭터입니다." }, { status: 400 });
    }

    await conn.execute("UPDATE users SET total_points = total_points - ? WHERE id = ?", [cost, user.id]);
    await conn.execute("INSERT INTO unlocks (user_id, item_type, item_key) VALUES (?, 'character', ?)", [user.id, characterId]);
    return NextResponse.json({ ok: true, remainingPoints: user.total_points - cost });
  } finally {
    conn.release();
  }
}
