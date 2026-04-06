import { NextRequest, NextResponse } from "next/server";
import { startBattle } from "@/lib/langchain/orchestrator";

export async function POST(req: NextRequest) {
  try {
    const { userId, topic, totalRounds, characterId } = await req.json();

    if (!userId || !topic) {
      return NextResponse.json(
        { error: "userId와 topic은 필수입니다." },
        { status: 400 }
      );
    }

    const { sessionState, userProfile } = await startBattle({
      userId,
      topic,
      totalRounds,
      characterId,
    });

    return NextResponse.json({ sessionState, userProfile });
  } catch (error) {
    console.error("Battle start error:", error);
    return NextResponse.json(
      { error: "배틀 시작에 실패했습니다." },
      { status: 500 }
    );
  }
}
