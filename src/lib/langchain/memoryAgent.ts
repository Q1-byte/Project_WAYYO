import { ChatGroq } from "@langchain/groq";
import { ChatPromptTemplate } from "@langchain/core/prompts";

const model = new ChatGroq({
  model: "llama-3.3-70b-versatile",
  maxTokens: 500,
  apiKey: process.env.GROQ_API_KEY,
  maxRetries: 0,
});

const memoryPrompt = ChatPromptTemplate.fromMessages([
  [
    "system",
    `당신은 데카르트의 전략 참모입니다.
유저의 과거 배틀 기록을 분석해 다음 배틀을 위한 공략 메모를 작성하십시오.
출력은 반드시 아래 형식을 따르십시오:

[유저 공략 메모]
- 자주 쓰는 오류:
- 취약 포인트:
- 감정 패턴: (anger 70+ 상태에서 어떻게 반응하는가)
- 권장 초기 전략: DEFLECT / COLLAPSE / PRESSURE / MOCK 중 1개
- 경고: (이 유저가 잘 쓰는 반박 패턴)`,
  ],
  ["human", "유저 과거 기록:\n{userHistory}"],
]);

export async function generateUserMemo(
  userProfile: string | null
): Promise<string | null> {
  if (!userProfile) return null;

  const response = await memoryPrompt.pipe(model).invoke({
    userHistory: userProfile,
  });

  return typeof response.content === "string"
    ? response.content
    : JSON.stringify(response.content);
}
