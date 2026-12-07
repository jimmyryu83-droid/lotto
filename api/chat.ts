import { GoogleGenAI } from '@google/genai';

// Vercel Serverless Function: Gemini AI 로또 챗봇 서버 프록시
// 브라우저에 API 키를 노출하지 않고 모바일/PC 어디서나 안전하게 AI 응답을 스트리밍합니다.
export default async function handler(req: any, res: any) {
  // CORS 헤더 설정
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization'
  );

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'POST 요청만 지원합니다.' });
    return;
  }

  // 서버 환경 변수에서 API 키 로드 (Vercel 환경 변수 우선)
  const serverApiKey =
    process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY || '';

  const body =
    typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};

  // 사용자가 직접 입력한 커스텀 키가 있으면 우선 사용, 없으면 서버 공용 키 사용
  const apiKey = (body.customApiKey || '').trim() || serverApiKey.trim();

  if (!apiKey) {
    res.status(503).json({
      error: 'SERVER_API_KEY_MISSING',
      message: '서버에 Gemini API 키가 설정되지 않았습니다.',
    });
    return;
  }

  const { contents, systemInstruction } = body;

  if (!Array.isArray(contents) || contents.length === 0) {
    res.status(400).json({ error: '대화 내용(contents)이 필요합니다.' });
    return;
  }

  // 서버 레벨 도메인 가드레일 (로또/행운 무관한 일반 요청 남용 방지)
  const serverDomainGuardrail =
    '필수 정책: 당신은 로또 6/45 통계 분석 웹사이트 전용 챗봇입니다. 로또·통계·번호 추천·꿈 해몽·행운·인사와 무관한 요청(요리 레시피, 코딩, 숙제, 번역, 일반 지식 등)에는 실제 정보나 풀이를 절대 제공하지 말고, 유쾌하게 거절한 뒤 로또 주제로 안내하세요.';
  const finalSystemInstruction = systemInstruction
    ? `${serverDomainGuardrail}\n\n${systemInstruction}`
    : serverDomainGuardrail;

  try {
    const ai = new GoogleGenAI({ apiKey });

    // 빠르고 안정적인 모델 우선 시도 후 순차 폴백
    const modelCandidates = ['gemini-2.5-flash', 'gemini-2.0-flash'];
    let stream: any = null;
    let lastError: any = null;

    for (const modelName of modelCandidates) {
      try {
        stream = await ai.models.generateContentStream({
          model: modelName,
          contents,
          config: {
            systemInstruction: finalSystemInstruction,
            temperature: 0.9,
          },
        });
        break;
      } catch (err) {
        lastError = err;
      }
    }

    if (!stream) {
      throw lastError || new Error('Gemini 모델 호출에 실패했습니다.');
    }

    // 텍스트 스트리밍 응답 헤더
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');

    for await (const chunk of stream) {
      if (chunk.text) {
        res.write(chunk.text);
      }
    }

    res.end();
  } catch (error: any) {
    console.error('[Gemini Chat API Error]:', error);
    if (!res.headersSent) {
      res.status(500).json({
        error: 'GEMINI_REQUEST_FAILED',
        message: error?.message || 'Gemini 응답 생성 중 오류가 발생했습니다.',
      });
    } else {
      res.end();
    }
  }
}
