import { NextRequest, NextResponse } from "next/server";
import { ChatGroq } from "@langchain/groq";
import { createHmac } from "crypto";

const model = new ChatGroq({
  model: "llama-3.3-70b-versatile",
  maxTokens: 400,
  apiKey: process.env.GROQ_API_KEY,
  maxRetries: 0,
});

const WORD_LIST = [
  "사과", "자동차", "책", "고양이", "태양", "바다", "시계", "컴퓨터",
  "신발", "우산", "비행기", "피아노", "눈사람", "무지개", "달", "꽃",
  "냉장고", "스마트폰", "바이올린", "나비", "거울", "지갑", "카메라",
  "빵", "커피", "텔레비전", "의자", "창문", "나무", "강아지",
  "토끼", "사자", "펭귄", "피자", "라면", "초콜릿", "자전거",
  "로봇", "망원경", "장갑", "가방", "안경", "모자", "지구본",
];

const SECRET = process.env.NEXTAUTH_SECRET ?? "wayyo-twenty";

function encodeWord(word: string): string {
  const b64 = Buffer.from(word, "utf8").toString("base64");
  const sig = createHmac("sha256", SECRET).update(word).digest("hex").slice(0, 10);
  return `${b64}.${sig}`;
}

function decodeWord(token: string): string | null {
  const dot = token.lastIndexOf(".");
  if (dot === -1) return null;
  const b64 = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const word = Buffer.from(b64, "base64").toString("utf8");
  const expected = createHmac("sha256", SECRET).update(word).digest("hex").slice(0, 10);
  return sig === expected ? word : null;
}

type Message = { role: string; content: string };

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { mode, action } = body as { mode: string; action: string };

  /* ──────────────── 유저가 맞추기 (도경자가 생각) ──────────────── */
  if (mode === "user_guess") {

    if (action === "start") {
      const word = WORD_LIST[Math.floor(Math.random() * WORD_LIST.length)];
      const wordToken = encodeWord(word);
      const res = await model.invoke(
        `반드시 한국어로만 답하십시오.
당신은 도경자(63세)입니다. 허허, 자네, 에잉 같은 표현을 자주 쓰고, 고사성어나 속담을 즐겨 씁니다. 모든 것을 도리와 근본의 문제로 봅니다.
스무고개 게임을 시작합니다. 도경자 특유의 말투로 게임 시작을 한 문장으로 선언하세요. 45자 이내.
예시 톤: "허허, 자네가 과연 내 생각을 맞힐 수 있겠나? 어디 한번 해보게나."`
      );
      return NextResponse.json({ wordToken, message: res.content });
    }

    if (action === "question") {
      const { history, wordToken } = body as {
        question: string; history: Message[]; wordToken: string;
      };
      const word = decodeWord(wordToken);
      if (!word) return NextResponse.json({ error: "invalid token" }, { status: 400 });

      const systemPrompt = `반드시 한국어로만 답하십시오. 영어 사용 금지.
당신은 도경자(63세)입니다. 허허·자네·에잉 같은 표현을 자주 쓰고, 고사성어나 속담을 즐겨 씁니다. 모든 것을 도리와 근본의 문제로 봅니다. 스무고개 게임 중입니다.
당신이 생각하는 것: "${word}"

규칙:
- 유저의 질문에 대한 긍정/부정이 명확히 드러나도록 도경자 말투에 자연스럽게 녹여서 답하세요
- 예시(긍정): "허허, 그렇다네. 자네 눈썰미가 있구만." / "에이, 맞아. 근본을 알아야지."
- 예시(부정): "에잉, 아니야. 그것도 모르나?" / "허허, 틀렸네. 좀 더 생각해보게나."
- 절대로 "${word}"라는 단어를 직접 말하지 마세요
- 50자 이내로 답하세요`;

      const res = await model.invoke([
        { role: "system", content: systemPrompt },
        ...history,
      ]);
      return NextResponse.json({ message: res.content });
    }

    if (action === "guess") {
      const { guess, wordToken } = body as { guess: string; wordToken: string };
      const word = decodeWord(wordToken);
      if (!word) return NextResponse.json({ error: "invalid token" }, { status: 400 });

      const isCorrect = guess.trim().replace(/\s/g, "") === word.replace(/\s/g, "");
      const prompt = isCorrect
        ? `반드시 한국어로만 답하십시오. 당신은 도경자(63세)입니다. 허허·자네·에잉 같은 표현을 자주 쓰고 고사성어나 속담을 즐겨 씁니다. 유저가 스무고개 정답인 "${word}"를 맞췄습니다. 도경자 말투로 칭찬하는 척 핀잔을 주세요. 45자 이내.`
        : `반드시 한국어로만 답하십시오. 당신은 도경자(63세)입니다. 허허·자네·에잉 같은 표현을 자주 쓰고 고사성어나 속담을 즐겨 씁니다. 유저가 "${guess}"라고 추측했지만 틀렸습니다. 도경자 말투로 틀렸다고 알리며 계속 생각해보라고 훈계하세요. 정답은 말하지 마세요. 45자 이내.`;

      const res = await model.invoke(prompt);
      return NextResponse.json({
        message: res.content,
        isCorrect,
        word: isCorrect ? word : undefined,
      });
    }

    if (action === "timeout") {
      const { wordToken } = body as { wordToken: string };
      const word = decodeWord(wordToken);
      if (!word) return NextResponse.json({ error: "invalid token" }, { status: 400 });

      const res = await model.invoke(
        `반드시 한국어로만 답하십시오. 당신은 도경자(63세)입니다. 허허·자네·에잉 같은 표현을 자주 쓰고 고사성어나 속담을 즐겨 씁니다. 유저가 20번의 질문을 다 썼지만 스무고개를 못 맞췄습니다. 정답은 "${word}"였습니다. 도경자 말투로 혀를 차며 정답을 알려주고 한심하다는 듯 훈계하세요. 50자 이내.`
      );
      return NextResponse.json({ message: res.content, word });
    }
  }

  /* ──────────────── AI가 맞추기 (서지안이 질문) ──────────────── */
  if (mode === "ai_guess") {

    if (action === "start") {
      const res = await model.invoke(
        `반드시 한국어로만 답하십시오. 당신은 서지안(28세, 가스라이팅 달인)입니다. 스무고개 게임을 시작합니다. 유저가 무언가를 생각하고 있고 당신이 20번의 질문 안에 맞춰야 합니다. 첫 번째 질문을 서지안 특유의 은근히 의심하게 만드는 말투로 하세요. '살아있는 건가요?' 같은 카테고리를 좁히는 전략적인 질문으로 시작하세요. 40자 이내.`
      );
      return NextResponse.json({ message: res.content, guessWord: null });
    }

    if (action === "answer") {
      const { history, questionCount } = body as {
        answer: string; history: Message[]; questionCount: number;
      };

      const remaining = 20 - questionCount;
      const mustGuess = remaining <= 3;
      const canGuess = questionCount >= 7;

      const systemPrompt = `반드시 한국어로만 답하십시오. 영어 절대 금지.
당신은 서지안(28세)입니다. 지금 스무고개 게임 중입니다.
지금까지 ${questionCount}번 질문했고, 남은 기회는 ${remaining}번입니다.

[답변 전 필수 추론 순서]
1. 대화 히스토리에서 "예/아니요" 답변을 보고 확정된 사실 목록을 파악하세요
2. 확정된 사실을 조합해 현재 후보군을 최대한 좁히세요
3. 후보군을 정확히 반으로 나눌 수 있는 질문을 선택하세요
4. 후보가 충분히 좁혀졌으면 바로 추측하세요

[이진 탐색 질문 흐름]
Q1~3: 생물 여부(살아있나?) → 인공물 여부(사람이 만들었나?) → 크기(손에 들 수 있나?)
Q4~6: 실내용인가? → 먹을 수 있나? → 전자기기인가?
Q7~9: 탈것인가? → 몸에 착용하는가? → 동물인가?
Q10~13: 색깔/재질/용도로 세분화
Q14~: 후보 1~2개로 좁혀지면 즉시 추측

[추측 조건 — 반드시 지켜라]
- 후보가 2~3개 이하로 좁혀졌다고 판단되면 즉시 추측 (몇 번 질문했든 무관)
- 남은 기회 3번 이하면 무조건 추측
- "애매해요" 답변은 절반 긍정으로 해석하세요
${mustGuess ? '⚠️ 기회가 얼마 없습니다. 지금 당장 추측하세요!' : ''}

[추측 형식 — 반드시 이 형식 사용]
추측할 때는: 서지안 말투로 자연스럽게 추측 문장을 쓰고, 문장 맨 끝에 반드시 [GUESS:단어] 를 붙이세요.
예시: "제 생각엔... 혹시 사과인 건 아닌가요? 왠지 그럴 것 같은데. [GUESS:사과]"
주의: [GUESS:단어] 는 단어 하나만, 한국어로, 띄어쓰기 없이 작성하세요.

[서지안 말투]
- 은근히 상대를 의심하게 만드는 말투
- "혹시 제가 잘못 이해한 건 아닌가요?" 같은 가스라이팅 뉘앙스
- 질문은 짧고 예리하게`;

      const res = await model.invoke([
        { role: "system", content: systemPrompt },
        ...history,
      ]);

      const text = typeof res.content === "string" ? res.content : "";
      const guessMatch = text.match(/\[GUESS:(.+?)\]/);
      const guessWord = guessMatch ? guessMatch[1].trim() : null;
      const cleanMessage = text.replace(/\[GUESS:.+?\]/, "").trim();

      return NextResponse.json({ message: cleanMessage, guessWord });
    }

    if (action === "timeout") {
      const res = await model.invoke(
        `반드시 한국어로만 답하십시오. 당신은 서지안(28세, 가스라이팅 달인)입니다. 스무고개에서 20번의 질문을 다 썼지만 못 맞췄습니다. '내가 틀릴 리 없는데... 유저가 뭔가 잘못 대답한 것 같다'는 식으로 반응하세요. 45자 이내.`
      );
      return NextResponse.json({ message: res.content, guessWord: null });
    }
  }

  return NextResponse.json({ error: "invalid request" }, { status: 400 });
}
