import { runBattleRound, SessionState, BattleAnalysis } from "./battleChain";
import { runJudge, JudgeResult } from "./judgeChain";
import { calculatePoints, saveToDB } from "../db/battleService";
import { getUserProfile, updateUserProfile } from "./userProfileStore";
import { generateUserMemo } from "./memoryAgent";

// 배틀 시작
export async function startBattle({
  userId,
  topic,
  totalRounds,
  characterId,
}: {
  userId: string;
  topic: string;
  totalRounds?: number;
  characterId?: string;
}) {
  // 유저 프로파일 로드 → Memory Agent로 공략 메모 생성
  const rawProfile = await getUserProfile(userId);
  const userProfile = await generateUserMemo(rawProfile);

  const sessionState: SessionState = {
    userId,
    topic,
    totalRounds: totalRounds ?? 3,
    round: 1,
    angerGauge: 0,
    errorCount: 0,
    history: [],
    battleLog: [],
    characterId: characterId ?? "descartes",
  };

  return { sessionState, userProfile };
}

// 턴 처리
export async function processTurn({
  userMessage,
  sessionState,
  userProfile,
}: {
  userMessage: string;
  sessionState: SessionState;
  userProfile: string | null;
}): Promise<{
  aiResponse: string;
  analysis: BattleAnalysis | null;
  sessionState: SessionState;
  isLastRound: boolean;
  judgeResult?: JudgeResult;
  pointsEarned?: number;
}> {
  // 1. 배틀 라운드 실행
  const { aiResponse, analysis, updatedState } = await runBattleRound({
    userMessage,
    history: sessionState.history,
    userProfile,
    sessionState,
  });

  // 대화 히스토리 누적
  const newHistory = [
    ...sessionState.history,
    { role: "human", content: userMessage },
    { role: "assistant", content: aiResponse },
  ];

  const newLog = [
    ...sessionState.battleLog,
    { role: "user", content: userMessage },
    { role: "ai", content: aiResponse },
  ];

  const newState: SessionState = {
    ...sessionState,
    ...updatedState,
    history: newHistory,
    battleLog: newLog,
  };

  // 2. 마지막 라운드인지 체크 → 자동 판정
  const isLastRound = newState.round > newState.totalRounds;

  if (isLastRound) {
    const result = await endBattle(newState);
    return {
      aiResponse,
      analysis,
      sessionState: newState,
      isLastRound: true,
      judgeResult: result.judgeResult,
      pointsEarned: result.pointsEarned,
    };
  }

  return { aiResponse, analysis, sessionState: newState, isLastRound: false };
}

// 배틀 종료 + 판정
async function endBattle(sessionState: SessionState) {
  // 3. Judge Agent 자동 호출
  const judgeResult = await runJudge(sessionState.battleLog);

  // 4. 포인트 계산
  const pointsEarned = calculatePoints({
    winner: judgeResult.winner,
    userScore: judgeResult.userScore,
    sessionState,
  });

  // 5. DB 저장
  await saveToDB({
    userId: sessionState.userId,
    battleLog: sessionState.battleLog,
    winner: judgeResult.winner,
    userScore: judgeResult.userScore,
    aiScore: judgeResult.aiScore,
    pointsEarned,
    topic: sessionState.topic,
    sessionState,
    judgeReport: judgeResult.judgeReport,
  });

  // 6. 유저 프로파일 업데이트 (다음 배틀에 활용)
  await updateUserProfile(sessionState.userId, {
    battleLog: sessionState.battleLog,
    judgeReport: judgeResult.judgeReport,
    winner: judgeResult.winner,
    errorCount: sessionState.errorCount,
  });

  return { judgeResult, pointsEarned };
}
