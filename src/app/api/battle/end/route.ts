import { NextRequest, NextResponse } from "next/server";
import { runJudge } from "@/lib/langchain/judgeChain";
import { calculatePoints, saveToDB } from "@/lib/db/battleService";
import { SessionState } from "@/lib/langchain/battleChain";

// 수동 배틀 종료용 (보통은 orchestrator에서 자동 호출됨)
export async function POST(req: NextRequest) {
  try {
    const { sessionState } = (await req.json()) as {
      sessionState: SessionState;
    };

    if (!sessionState || !sessionState.battleLog?.length) {
      return NextResponse.json(
        { error: "sessionState와 battleLog가 필요합니다." },
        { status: 400 }
      );
    }

    // Judge Agent 호출
    const judgeResult = await runJudge(sessionState.battleLog);

    // 포인트 계산
    const pointsEarned = calculatePoints({
      winner: judgeResult.winner,
      userScore: judgeResult.userScore,
      sessionState,
    });

    // DB 저장
    const { grantedBadges, battleId } = await saveToDB({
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

    return NextResponse.json({
      judgeResult,
      pointsEarned,
      grantedBadges,
      battleId,
    });
  } catch (error) {
    console.error("Battle end error:", error);
    return NextResponse.json(
      { error: "배틀 종료 처리에 실패했습니다." },
      { status: 500 }
    );
  }
}
