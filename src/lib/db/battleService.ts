import pool from "./client";
import type { PoolConnection } from "mysql2/promise";
import type { RowDataPacket } from "mysql2";
import { SessionState } from "../langchain/battleChain";
import { randomUUID } from "crypto";

// 배지 자동 해금 체크
async function checkAndGrantBadges(
  conn: PoolConnection,
  userId: string,
  battle: {
    winner: string;
    userScore: number;
    angerGauge: number;
    characterId: string;
    roundsPlayed: number;
  }
): Promise<string[]> {
  const isWin = battle.winner === "user" || battle.winner === "사용자";

  const [userRows] = await conn.execute<RowDataPacket[]>(
    `SELECT total_battles, win_count, win_streak FROM users WHERE id = ?`,
    [userId]
  );
  const user = userRows[0];

  const candidates: string[] = [];

  // 단순 카운트 기반
  if (user.total_battles >= 1) candidates.push("first_battle");
  if (isWin && user.win_count >= 1) candidates.push("first_win");
  if (user.win_streak >= 3) candidates.push("win_streak_3");
  if (user.win_count >= 10) candidates.push("ten_wins");
  if (user.win_count >= 50) candidates.push("fifty_wins");

  // 이번 배틀 기반
  if (isWin && battle.angerGauge >= 60) candidates.push("cold_logic");
  if (isWin && battle.angerGauge >= 70) candidates.push("survive_rage");
  if (battle.angerGauge >= 80) candidates.push("anger_maker");
  if (isWin && battle.roundsPlayed === 1 && battle.userScore >= 80) candidates.push("quick_finish");
  if (battle.userScore >= 95) candidates.push("perfect_score");

  // 맹금연 킬러: 맹금연 상대 누적 5승
  if (isWin && battle.characterId === "maenggeumyeon") {
    const [rows] = await conn.execute<RowDataPacket[]>(
      `SELECT COUNT(*) as cnt FROM battles
       WHERE user_id = ? AND ai_character = 'maenggeumyeon' AND winner IN ('user', '사용자')`,
      [userId]
    );
    if (rows[0].cnt >= 5) candidates.push("maenggeumyeon_killer");
  }

  // 오류 수집가: 누적 error_count 합계 20 이상
  const [errorRows] = await conn.execute<RowDataPacket[]>(
    `SELECT COALESCE(SUM(final_error_count), 0) as total FROM battles WHERE user_id = ?`,
    [userId]
  );
  if (errorRows[0].total >= 20) candidates.push("error_collector");

  // 이미 가진 배지 제외 후 INSERT IGNORE
  const granted: string[] = [];
  for (const badgeKey of candidates) {
    const [result] = await conn.execute(
      `INSERT IGNORE INTO unlocks (id, user_id, item_type, item_key, unlock_method, unlocked_at)
       VALUES (UUID(), ?, 'badge', ?, 'auto', NOW())`,
      [userId, badgeKey]
    ) as any;
    if (result.affectedRows > 0) granted.push(badgeKey);
  }

  return granted;
}

// 포인트 계산
export function calculatePoints({
  winner,
  userScore,
  sessionState,
}: {
  winner: string;
  userScore: number;
  sessionState: SessionState;
}): number {
  let points = 0;

  // 기본 포인트
  if (winner === "사용자" || winner === "user") {
    points += 100;
  } else if (winner === "무승부" || winner === "draw") {
    points += 40;
  } else {
    points += 10; // 패배 참여 보상
  }

  // Judge 점수 보너스
  if (userScore >= 90) {
    points += 60;
  } else if (userScore >= 80) {
    points += 30;
  }

  // error_count 보너스
  if (sessionState.errorCount >= 5) {
    points += 20;
  }

  return points;
}

// 배틀 결과 DB 저장
export async function saveToDB({
  userId,
  battleLog,
  winner,
  userScore,
  aiScore,
  pointsEarned,
  topic,
  sessionState,
  judgeReport,
}: {
  userId: string;
  battleLog: { role: string; content: string }[];
  winner: string;
  userScore: number;
  aiScore: number;
  pointsEarned: number;
  topic: string;
  sessionState: SessionState;
  judgeReport: string;
}) {
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    // 1. battles 테이블에 저장
    const battleId = randomUUID();
    const [battleResult] = await conn.execute(
      `INSERT INTO battles (
        id, user_id, topic, rounds_total, rounds_played,
        ai_character, winner, user_score, ai_score, points_earned,
        final_anger_gauge, final_error_count, max_anger_gauge,
        judge_report, battle_log, status, ended_at
      ) VALUES (
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?,
        ?, ?, 'completed', NOW()
      )`,
      [
        battleId,
        userId,
        topic,
        sessionState.totalRounds,
        sessionState.round - 1,
        sessionState.characterId || "descartes",
        winner,
        userScore,
        aiScore,
        pointsEarned,
        parseInt(String(sessionState.angerGauge)) || 0,
        parseInt(String(sessionState.errorCount)) || 0,
        parseInt(String(sessionState.angerGauge)) || 0,
        judgeReport,
        JSON.stringify(battleLog),
      ]
    );

    // 2. users 테이블 업데이트 (포인트, 승/패 카운트)
    const winnerNormalized = winner === "사용자" || winner === "user" ? "user" : winner;

    let updateQuery = `
      UPDATE users SET
        total_points = total_points + ?,
        total_battles = total_battles + 1,
    `;

    if (winnerNormalized === "user") {
      updateQuery += `
        win_count = win_count + 1,
        win_streak = win_streak + 1,
        max_win_streak = GREATEST(max_win_streak, win_streak + 1),
      `;
    } else if (winnerNormalized === "무승부" || winnerNormalized === "draw") {
      updateQuery += `
        draw_count = draw_count + 1,
        win_streak = 0,
      `;
    } else {
      updateQuery += `
        loss_count = loss_count + 1,
        win_streak = 0,
      `;
    }

    updateQuery += `
        updated_at = NOW()
      WHERE id = ?
    `;

    await conn.execute(updateQuery, [pointsEarned, userId]);

    // 3. leaderboard_weekly 업데이트 (이번 주 월요일 기준)
    const isWinForWeekly = winner === "user" || winner === "사용자";
    await conn.execute(
      `INSERT INTO leaderboard_weekly (id, user_id, week_start, weekly_points, weekly_wins, weekly_battles)
       VALUES (UUID(), ?, DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) DAY), ?, ?, 1)
       ON DUPLICATE KEY UPDATE
         weekly_points = weekly_points + VALUES(weekly_points),
         weekly_wins = weekly_wins + VALUES(weekly_wins),
         weekly_battles = weekly_battles + 1`,
      [userId, pointsEarned, isWinForWeekly ? 1 : 0]
    );

    // 4. point_history 기록
    await conn.execute(
      `INSERT INTO point_history (id, user_id, points, reason, description, created_at)
       VALUES (UUID(), ?, ?, ?, ?, NOW())`,
      [
        userId,
        pointsEarned,
        "battle_result",
        `배틀 결과: ${winner} / 스코어: ${userScore} vs ${aiScore}`,
      ]
    );

    // 4. 배지 자동 해금 체크
    const grantedBadges = await checkAndGrantBadges(conn, userId, {
      winner,
      userScore,
      angerGauge: parseInt(String(sessionState.angerGauge)) || 0,
      characterId: sessionState.characterId || "",
      roundsPlayed: sessionState.round - 1,
    });

    await conn.commit();

    const [streakRows] = await conn.execute<RowDataPacket[]>(
      `SELECT win_streak FROM users WHERE id = ?`,
      [userId]
    );
    const winStreak = Number((streakRows[0] as RowDataPacket)?.win_streak ?? 0);

    return { grantedBadges, battleId, winStreak };
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}
