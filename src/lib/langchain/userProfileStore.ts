import pool from "../db/client";
import type { RowDataPacket } from "mysql2";

interface InsightRow extends RowDataPacket {
  insight: string;
}

// 유저 프로파일 조회 (최근 인사이트 5개)
export async function getUserProfile(userId: string): Promise<string | null> {
  try {
    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.execute<InsightRow[]>(
        `SELECT insight FROM user_insights WHERE user_id = ? ORDER BY created_at DESC LIMIT 5`,
        [userId]
      );
      if (rows.length === 0) return null;
      return rows.map((r) => r.insight).join("\n");
    } finally {
      conn.release();
    }
  } catch {
    return null;
  }
}

// 배틀 후 인사이트 저장
export async function updateUserProfile(
  userId: string,
  {
    judgeReport,
    winner,
    errorCount,
  }: {
    battleLog: { role: string; content: string }[];
    judgeReport: string;
    winner: string;
    errorCount: number;
  }
) {
  try {
    const insight = buildInsight({ judgeReport, winner, errorCount });
    const conn = await pool.getConnection();
    try {
      await conn.execute(
        `INSERT INTO user_insights (id, user_id, insight, created_at) VALUES (UUID(), ?, ?, NOW())`,
        [userId, insight]
      );
    } finally {
      conn.release();
    }
  } catch (error) {
    console.error("updateUserProfile error:", error);
  }
}

function buildInsight({
  judgeReport,
  winner,
  errorCount,
}: {
  judgeReport: string;
  winner: string;
  errorCount: number;
}): string {
  return `배틀 결과: ${winner === "user" || winner === "사용자" ? "유저 승" : "AI 승"}
누적 오류 수: ${errorCount}
판정 요약: ${judgeReport.slice(0, 200)}`.trim();
}
