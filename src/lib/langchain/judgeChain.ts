import { ChatGroq } from "@langchain/groq";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { getJudgePrompt } from "../prompts/judgeAgent";

export interface JudgeResult {
  judgeReport: string;
  winner: string;
  userScore: number;
  aiScore: number;
}

const model = new ChatGroq({
  model: "llama-3.3-70b-versatile",
  maxTokens: 1500,
  apiKey: process.env.GROQ_API_KEY,
  maxRetries: 0,
});

export async function runJudge(
  battleLog: { role: string; content: string }[],
  characterId?: string
): Promise<JudgeResult> {
  const prompt = getJudgePrompt(characterId);

  const judgePrompt = ChatPromptTemplate.fromMessages([
    ["system", prompt],
    ["human", "다음 배틀 전체 로그를 판정하십시오:\n\n{battleLog}"],
  ]);

  const chain = judgePrompt.pipe(model);

  const logText = battleLog
    .map((turn, i) => `[Round ${Math.floor(i / 2) + 1}] ${turn.role}: ${turn.content}`)
    .join("\n\n");

  const response = await chain.invoke({ battleLog: logText });

  const content =
    typeof response.content === "string"
      ? response.content
      : JSON.stringify(response.content);

  const winner = content.match(/\*\*승자\*\*:\s*(.+)/)?.[1]?.trim() ?? "무승부";
  const userScore = parseInt(content.match(/사용자\s*\(\s*(\d+)\s*점?\s*\)/)?.[1] ?? "0");
  const aiScore = parseInt(content.match(/AI\s*\(\s*(\d+)\s*점?\s*\)/)?.[1] ?? "0");

  return { judgeReport: content, winner, userScore, aiScore };
}
