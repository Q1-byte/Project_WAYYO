import { NextRequest } from "next/server";
import { buildChain, SessionState, BattleAnalysis } from "@/lib/langchain/battleChain";
import { runJudge } from "@/lib/langchain/judgeChain";
import { calculatePoints, saveToDB } from "@/lib/db/battleService";
import { updateUserProfile } from "@/lib/langchain/userProfileStore";

export async function POST(req: NextRequest) {
  const { userMessage, sessionState, userProfile }: {
    userMessage: string;
    sessionState: SessionState;
    userProfile: string | null;
  } = await req.json();

  if (!userMessage || !sessionState) {
    return new Response(JSON.stringify({ error: "userMessage와 sessionState는 필수입니다." }), { status: 400 });
  }

  const encoder = new TextEncoder();
  let ctrl!: ReadableStreamDefaultController<Uint8Array>;

  const stream = new ReadableStream<Uint8Array>({
    start(c) { ctrl = c; },
  });

  const send = (data: object) => {
    ctrl.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
  };

  (async () => {
    try {
      // 1. 캐릭터별 배틀 체인 스트리밍
      const characterChain = buildChain(sessionState.characterId);
      const chainStream = await characterChain.stream({
        userMessage,
        history: sessionState.history,
        userProfile: userProfile ? `[유저 프로파일]\n${userProfile}` : "[신규 유저 - 프로파일 없음]",
        anger_gauge: sessionState.angerGauge,
        error_count: sessionState.errorCount,
        round: sessionState.round,
      });

      let fullContent = "";
      for await (const chunk of chainStream) {
        const text = typeof chunk.content === "string"
          ? chunk.content
          : Array.isArray(chunk.content)
          ? chunk.content.map((c: unknown) => (typeof c === "string" ? c : "")).join("")
          : "";
        if (text) {
          fullContent += text;
          send({ type: "text", text });
        }
      }

      // 2. JSON 분석 블록 파싱
      const jsonMatch = fullContent.match(/\{[\s\S]*?"next_target"[\s\S]*?\}/);
      let analysis: BattleAnalysis | null = null;
      if (jsonMatch) {
        try { analysis = JSON.parse(jsonMatch[0]); } catch { /* ignore */ }
      }

      // 3. 상태 업데이트
      const newHistory = [
        ...sessionState.history,
        { role: "human", content: userMessage },
        { role: "assistant", content: fullContent },
      ];
      const newLog = [
        ...sessionState.battleLog,
        { role: "user", content: userMessage },
        { role: "ai", content: fullContent },
      ];
      const newState: SessionState = {
        ...sessionState,
        angerGauge: parseInt(String(analysis?.anger_gauge ?? sessionState.angerGauge)) || 0,
        errorCount: parseInt(String(analysis?.error_count ?? sessionState.errorCount)) || 0,
        round: sessionState.round + 1,
        history: newHistory,
        battleLog: newLog,
      };

      // 4. 마지막 라운드 체크
      const isLastRound = newState.round > newState.totalRounds;

      if (isLastRound) {
        send({ type: "status", message: "판정 중..." });

        const judgeResult = await runJudge(newState.battleLog, newState.characterId);
        const pointsEarned = calculatePoints({
          winner: judgeResult.winner,
          userScore: judgeResult.userScore,
          sessionState: newState,
        });

        let battleId: string | undefined;
        let winStreak = 0;
        try {
          const saved = await saveToDB({
            userId: newState.userId,
            battleLog: newState.battleLog,
            winner: judgeResult.winner,
            userScore: judgeResult.userScore,
            aiScore: judgeResult.aiScore,
            pointsEarned,
            topic: newState.topic,
            sessionState: newState,
            judgeReport: judgeResult.judgeReport,
          });
          battleId = saved.battleId;
          winStreak = saved.winStreak;
        } catch (e) {
          console.error("saveToDB error:", e);
        }

        try {
          await updateUserProfile(newState.userId, {
            battleLog: newState.battleLog,
            judgeReport: judgeResult.judgeReport,
            winner: judgeResult.winner,
            errorCount: newState.errorCount,
          });
        } catch (e) {
          console.error("updateUserProfile error:", e);
        }

        send({ type: "done", sessionState: newState, isLastRound: true, judgeResult, pointsEarned, battleId, winStreak });
      } else {
        send({ type: "done", sessionState: newState, isLastRound: false });
      }
    } catch (error) {
      console.error("Stream turn error:", error);
      send({ type: "error", error: String(error) });
    } finally {
      ctrl.close();
    }
  })();

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "Connection": "keep-alive",
    },
  });
}
