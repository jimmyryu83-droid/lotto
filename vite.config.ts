import { defineConfig, loadEnv, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { GoogleGenAI } from '@google/genai';

// 동행복권 API 프록시 및 데이터 정규화 미들웨어 플러그인
function lottoApiProxyPlugin(): Plugin {
  return {
    name: 'vite-plugin-dhlottery-proxy',
    configureServer(server) {
      server.middlewares.use('/api/lotto', async (req, res) => {
        try {
          const url = new URL(req.url || '', 'http://localhost');
          const drwNo = url.searchParams.get('drwNo');

          if (!drwNo) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ returnValue: 'fail', message: 'drwNo(회차 번호) 파라미터가 필요합니다.' }));
            return;
          }

          // 동행복권 최신 6/45 API 호출 (2026 개편 신규 엔드포인트 연동)
          const targetUrl = `https://www.dhlottery.co.kr/lt645/selectPstLt645Info.do?srchLtEpsd=${drwNo}&_=${Date.now()}`;
          const response = await fetch(targetUrl, {
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
              'Referer': 'https://www.dhlottery.co.kr/',
              'Accept': 'application/json, text/plain, */*'
            }
          });

          const data = await response.json();
          const item = data?.data?.list?.[0];

          if (item && item.tm1WnNo) {
            // 날짜 포맷 (YYYYMMDD -> YYYY-MM-DD)
            const rawDate = String(item.ltRflYmd || '');
            const formattedDate = rawDate.length === 8 
              ? `${rawDate.slice(0, 4)}-${rawDate.slice(4, 6)}-${rawDate.slice(6, 8)}`
              : rawDate;

            const numbers = [
              item.tm1WnNo,
              item.tm2WnNo,
              item.tm3WnNo,
              item.tm4WnNo,
              item.tm5WnNo,
              item.tm6WnNo
            ];

            // 동행복권 getLottoNumber 표준 규격 및 추가 호환 필드 반환
            const normalized = {
              returnValue: 'success',
              drwNo: Number(item.ltEpsd),
              drwNoDate: formattedDate,
              drwtNo1: item.tm1WnNo,
              drwtNo2: item.tm2WnNo,
              drwtNo3: item.tm3WnNo,
              drwtNo4: item.tm4WnNo,
              drwtNo5: item.tm5WnNo,
              drwtNo6: item.tm6WnNo,
              bnusNo: item.bnsWnNo,
              firstWinamnt: item.rnk1WnAmt,
              firstPrzwnerCo: item.rnk1WnNope,
              // 앱 내부에서 바로 쓸 수 있는 직관적인 객체 필드
              round: Number(item.ltEpsd),
              date: formattedDate,
              numbers,
              bonus: item.bnsWnNo
            };

            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify(normalized));
          } else {
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ returnValue: 'fail', message: '해당 회차 당첨 정보가 없습니다.' }));
          }
        } catch (error) {
          console.error('[동행복권 프록시 오류]:', error);
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ returnValue: 'fail', message: '프록시 통신 오류가 발생했습니다.' }));
        }
      });
    }
  };
}

// 로컬 개발 서버용 Gemini 챗봇 프록시 미들웨어 (/api/chat)
function geminiChatProxyPlugin(env: Record<string, string>): Plugin {
  return {
    name: 'vite-plugin-gemini-chat-proxy',
    configureServer(server) {
      server.middlewares.use('/api/chat', async (req, res) => {
        if (req.method === 'OPTIONS') {
          res.statusCode = 200;
          res.end();
          return;
        }

        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ error: 'POST 요청만 지원합니다.' }));
          return;
        }

        try {
          // 요청 본문(body) 수집
          const rawBody = await new Promise<string>((resolve, reject) => {
            let data = '';
            req.on('data', (chunk) => {
              data += chunk;
            });
            req.on('end', () => resolve(data));
            req.on('error', reject);
          });

          const body = JSON.parse(rawBody || '{}');
          const serverApiKey =
            env.GEMINI_API_KEY ||
            env.VITE_GEMINI_API_KEY ||
            process.env.GEMINI_API_KEY ||
            '';
          const apiKey = (body.customApiKey || '').trim() || serverApiKey.trim();

          if (!apiKey) {
            res.statusCode = 503;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(
              JSON.stringify({
                error: 'SERVER_API_KEY_MISSING',
                message: '로컬 .env에 GEMINI_API_KEY가 설정되지 않았습니다.',
              })
            );
            return;
          }

          const ai = new GoogleGenAI({ apiKey });
          const modelCandidates = ['gemini-2.5-flash', 'gemini-2.0-flash'];
          let stream: any = null;
          let lastError: any = null;

          for (const modelName of modelCandidates) {
            try {
              stream = await ai.models.generateContentStream({
                model: modelName,
                contents: body.contents,
                config: {
                  systemInstruction: body.systemInstruction,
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

          res.statusCode = 200;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.setHeader('Cache-Control', 'no-cache, no-transform');

          for await (const chunk of stream) {
            if (chunk.text) {
              res.write(chunk.text);
            }
          }
          res.end();
        } catch (error: any) {
          console.error('[로컬 Gemini 프록시 오류]:', error);
          if (!res.headersSent) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(
              JSON.stringify({
                error: 'GEMINI_REQUEST_FAILED',
                message: error?.message || 'Gemini 요청 처리 중 오류가 발생했습니다.',
              })
            );
          } else {
            res.end();
          }
        }
      });
    },
  };
}

// Vite 환경 설정
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react(), lottoApiProxyPlugin(), geminiChatProxyPlugin(env)],
    server: {
      port: 5173,
      host: true,
      open: false,
      proxy: {
        // 레거시 API 프록시 매핑 설정 (CORS 방지)
        '/api/dhlottery-legacy': {
          target: 'https://www.dhlottery.co.kr',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api\/dhlottery-legacy/, '/common.do?method=getLottoNumber')
        }
      }
    }
  };
});
