import { ChatGroq } from "@langchain/groq";
import {
  ChatPromptTemplate,
  MessagesPlaceholder,
} from "@langchain/core/prompts";
import { RunnableSequence } from "@langchain/core/runnables";
import { CHARACTER_PROMPTS } from "../prompts/characters";
import { BATTLE_AGENT_PROMPT } from "../prompts/battleAgent";

export interface SessionState {
  userId: string;
  topic: string;
  totalRounds: number;
  round: number;
  angerGauge: number;
  errorCount: number;
  history: { role: string; content: string }[];
  battleLog: { role: string; content: string }[];
  characterId?: string;
}

export interface BattleAnalysis {
  round: number;
  anger_gauge: number;
  error_count: number;
  detected_error: string;
  error_definition: string;
  strategy: string;
  opponent_level: string;
  attack_intensity: string;
  next_target: string;
}

const model = new ChatGroq({
  model: "llama-3.3-70b-versatile",
  maxTokens: 1000,
  apiKey: process.env.GROQ_API_KEY,
  maxRetries: 0,
});

function getPromptForCharacter(characterId?: string): string {
  if (characterId && CHARACTER_PROMPTS[characterId]) {
    return CHARACTER_PROMPTS[characterId];
  }
  // 기본값: 맹금연 (또는 구버전 데카르트 프롬프트)
  return CHARACTER_PROMPTS["maenggeumyeon"] ?? BATTLE_AGENT_PROMPT;
}

export function buildChain(characterId?: string) {
  const prompt = getPromptForCharacter(characterId);
  const battlePrompt = ChatPromptTemplate.fromMessages([
    ["system", prompt],
    new MessagesPlaceholder("history"),
    ["human", "{userMessage}"],
  ]);
  return RunnableSequence.from([battlePrompt, model]);
}

// 기본 체인 (하위 호환용)
export const battleChain = buildChain("maenggeumyeon");

export async function runBattleRound({
  userMessage,
  history,
  userProfile,
  sessionState,
}: {
  userMessage: string;
  history: { role: string; content: string }[];
  userProfile: string | null;
  sessionState: SessionState;
}) {
  const chain = buildChain(sessionState.characterId);
  const response = await chain.invoke({
    userMessage,
    history,
    userProfile: userProfile
      ? `[유저 프로파일]\n${userProfile}`
      : "[신규 유저 - 프로파일 없음]",
    anger_gauge: sessionState.angerGauge,
    error_count: sessionState.errorCount,
    round: sessionState.round,
  });

  const content =
    typeof response.content === "string"
      ? response.content
      : JSON.stringify(response.content);

  // JSON 블록 파싱 (Battle Agent가 매 턴 출력하는 분석 결과)
  const jsonMatch = content.match(/\{[\s\S]*?"next_target"[\s\S]*?\}/);
  let analysisJson: BattleAnalysis | null = null;

  if (jsonMatch) {
    try {
      analysisJson = JSON.parse(jsonMatch[0]);
    } catch {
      analysisJson = null;
    }
  }

  return {
    aiResponse: content,
    analysis: analysisJson,
    updatedState: {
      angerGauge: parseInt(String(analysisJson?.anger_gauge ?? sessionState.angerGauge)) || 0,
      errorCount: parseInt(String(analysisJson?.error_count ?? sessionState.errorCount)) || 0,
      round: sessionState.round + 1,
    },
  };
}
