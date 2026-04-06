import { NextRequest, NextResponse } from "next/server";
import { ChatGroq } from "@langchain/groq";

const model = new ChatGroq({
  model: "llama-3.3-70b-versatile",
  maxTokens: 300,
  apiKey: process.env.GROQ_API_KEY,
  maxRetries: 0,
});

const CHARACTER_WEAKNESSES: Record<string, string> = {
  maenggeumyeon:
    "물음표를 남발하며 상대 말을 되물어 혼란을 줍니다. 질문을 질문으로 역으로 되받아치거나 '그래서 당신 주장의 결론은 정확히 무엇인가요?'라고 핵심을 찌르면 흔들립니다.",
  chadongwi:
    "데이터와 수치에 집착합니다. 출처를 요구하거나 반례 사례를 들이밀면 무너집니다. 감정이나 인간적 가치로 공략하면 준비가 안 돼 있습니다.",
  seojian:
    "상대 말을 비틀어 유리하게 재해석합니다. '내가 한 말을 정확히 인용해보세요'라며 원문을 고수하면 효과적입니다. 일관성 없는 부분을 잡아내세요.",
  dogyeongja:
    "도덕적 우위를 주장하며 훈계합니다. 역사적 반례나 '그 기준이 지금 시대에도 유효한가요?'로 시대착오를 지적하면 흔들립니다.",
  yunjz:
    "아무것도 신경 안 쓰는 척합니다. '그럼 왜 반박하고 있나요?'처럼 참여 자체의 모순을 지적하거나 진지한 사실을 들이밀면 anger가 폭발합니다.",
};

export async function POST(req: NextRequest) {
  const { battleLog, characterId } = (await req.json()) as {
    battleLog: { role: string; content: string }[];
    characterId: string;
  };

  const recent = battleLog.slice(-6);
  const recentText = recent
    .map((m) => `${m.role === "user" ? "유저" : "AI"}: ${m.content.slice(0, 250)}`)
    .join("\n\n");

  const weakness = CHARACTER_WEAKNESSES[characterId] ?? "논리적 허점을 찾아 공략하세요.";

  const prompt = `반드시 한국어로만 답하십시오. 영어 사용 금지.
당신은 토론 배틀 코치입니다. 유저가 AI 캐릭터와 배틀 중입니다.

[캐릭터 약점 분석]
${weakness}

[최근 대화]
${recentText}

위 상황을 분석해서 유저가 지금 당장 쓸 수 있는 반박 전략 2가지를 한국어로 알려주세요.
- 각 전략은 한 문장(35자 이내), 구체적이고 즉시 실행 가능하게
- 캐릭터의 방금 발언 취약점을 직접 공략하는 내용으로

형식 (이것만 출력, 다른 말 없이):
전략1: [내용]
전략2: [내용]`;

  try {
    const response = await model.invoke(prompt);
    const text = typeof response.content === "string" ? response.content : "";

    const tips = text
      .split("\n")
      .filter((line) => /^전략\d:/.test(line.trim()))
      .map((line) => line.replace(/^전략\d:\s*/, "").trim())
      .slice(0, 2);

    if (tips.length === 0) {
      return NextResponse.json({ error: "힌트 파싱 실패" }, { status: 500 });
    }

    return NextResponse.json({ tips });
  } catch {
    return NextResponse.json({ error: "힌트 생성 실패" }, { status: 500 });
  }
}
