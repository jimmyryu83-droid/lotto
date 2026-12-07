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
            systemInstruction,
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
