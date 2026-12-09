import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI } from '@google/genai';
import {
    X,
    Send,
    Sparkles,
    Key,
    CheckCircle2,
    Trash2,
} from 'lucide-react';

export interface LottoDrawRecord {
    drwNo: number;
    drwNoDate?: string;
    numbers: number[];
    bonus: number;
}

interface LottoChatbotProps {
    historyData: LottoDrawRecord[];
    selectedNumbers: number[];
    onApplyNumbers: (numbers: number[]) => void;
    // QR 스캔(?action=chat) 등으로 챗봇을 자동으로 열기 위한 트리거 값
    autoOpenTrigger?: number;
}

interface ChatMessage {
    id: string;
    role: 'user' | 'model';
    text: string;
    recommendedNumbers?: number[];
}

const QUICK_PROMPTS = [
    '🌙 간밤에 꾼 꿈 해몽 번호 뽑아줘!',
    '🔥 요즘 잘 나오는 번호로 추천해줘',
    '🧐 내가 고른 번호 어때? 평가해줘',
    '🍀 오늘의 행운 번호 6개 점지해줘',
];

// 귀여운 럭키봇 마스코트 SVG 아이콘 컴포넌트
const LuckyBotAvatar: React.FC<{ size?: 'sm' | 'md' | 'lg' }> = ({ size = 'md' }) => {
    const dim = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-10 w-10';
    return (
        <div className={`${dim} shrink-0 select-none`}>
            <svg viewBox="0 0 64 64" className="h-full w-full drop-shadow-sm" fill="none">
                {/* 머리 위 네잎클로버 새싹 */}
                <path d="M32 16V9" stroke="#16A34A" strokeWidth="3" strokeLinecap="round" />
                <circle cx="27" cy="8" r="4.5" fill="#4ADE80" />
                <circle cx="37" cy="8" r="4.5" fill="#22C55E" />
                <circle cx="32" cy="4.5" r="4" fill="#86EFAC" />
                {/* 둥근 노란 행운볼 얼굴 */}
                <circle cx="32" cy="36" r="22" fill="#FEF08A" stroke="#F59E0B" strokeWidth="3" />
                {/* 반짝 하이라이트 */}
                <ellipse cx="23" cy="24" rx="5" ry="2.8" transform="rotate(-25 23 24)" fill="#FFFFFF" fillOpacity="0.8" />
                {/* 웃는 눈 */}
                <path d="M21 35C22.2 32.5 25.3 32.5 26.5 35" stroke="#451A03" strokeWidth="3" strokeLinecap="round" />
                <path d="M37.5 35C38.7 32.5 41.8 32.5 43 35" stroke="#451A03" strokeWidth="3" strokeLinecap="round" />
                {/* 발그레한 볼터치 */}
                <ellipse cx="19" cy="40" rx="3.8" ry="2.4" fill="#FB7185" fillOpacity="0.65" />
                <ellipse cx="45" cy="40" rx="3.8" ry="2.4" fill="#FB7185" fillOpacity="0.65" />
                {/* 귀여운 미소 */}
                <path d="M27.5 41.5C29.5 44.5 34.5 44.5 36.5 41.5" stroke="#451A03" strokeWidth="2.8" strokeLinecap="round" />
            </svg>
        </div>
    );
};

// 인라인 마크다운(**굵게**, *기울임*, `코드`)을 깔끔한 React 요소로 변환
function renderInlineMarkdown(line: string, keyPrefix: string): React.ReactNode[] {
    const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g;
    const parts = line.split(tokenRegex);

    return parts.map((part, idx) => {
        if (!part) return null;

        // **굵은 글씨**
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
            return (
                <strong key={`${keyPrefix}-b-${idx}`} className="font-extrabold text-slate-900">
                    {part.slice(2, -2)}
                </strong>
            );
        }

        // `인라인 코드/강조 태그`
        if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
            return (
                <span
                    key={`${keyPrefix}-c-${idx}`}
                    className="mx-0.5 inline-block rounded-md bg-amber-100/90 px-1.5 py-0.5 text-[12px] font-bold text-amber-900"
                >
                    {part.slice(1, -1)}
                </span>
            );
        }

        // *기울임*
        if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
            return (
                <em key={`${keyPrefix}-i-${idx}`} className="not-italic font-semibold text-orange-600">
                    {part.slice(1, -1)}
                </em>
            );
        }

        // 남은 고립된 마크다운 기호(** 등) 정리
        return <React.Fragment key={`${keyPrefix}-t-${idx}`}>{part.replace(/\*\*/g, '')}</React.Fragment>;
    });
}

// 말풍선 텍스트를 깔끔한 마크다운 구조(제목, 목록, 문단)로 렌더링
function renderChatMessageText(text: string): React.ReactNode {
    const lines = text.split('\n');
    const elements: React.ReactNode[] = [];

    lines.forEach((rawLine, index) => {
        const trimmed = rawLine.trim();

        // 빈 줄 처리 (연속 빈 줄은 하나만 여백으로 반영)
        if (!trimmed) {
            if (elements.length > 0) {
                elements.push(<div key={`sp-${index}`} className="h-2" />);
            }
            return;
        }

        // 구분선 (---, ***)
        if (/^([-*_]){3,}$/.test(trimmed)) {
            elements.push(<hr key={`hr-${index}`} className="my-2 border-amber-100" />);
            return;
        }

        // 제목 (#, ##, ###)
        const headingMatch = trimmed.match(/^#{1,4}\s+(.*)$/);
        if (headingMatch) {
            elements.push(
                <div
                    key={`h-${index}`}
                    className="mt-1.5 mb-1 text-[13.5px] font-extrabold text-orange-600"
                >
                    {renderInlineMarkdown(headingMatch[1], `h-${index}`)}
                </div>
            );
            return;
        }

        // 불릿 리스트 (- , * , • )
        const bulletMatch = trimmed.match(/^[-*•]\s+(.*)$/);
        if (bulletMatch) {
            elements.push(
                <div key={`ul-${index}`} className="flex items-start gap-1.5 pl-0.5 leading-relaxed">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                    <span className="flex-1">{renderInlineMarkdown(bulletMatch[1], `ul-${index}`)}</span>
                </div>
            );
            return;
        }

        // 번호 리스트 (1. , 2. )
        const orderedMatch = trimmed.match(/^(\d+)\.\s+(.*)$/);
        if (orderedMatch) {
            elements.push(
                <div key={`ol-${index}`} className="flex items-start gap-1.5 pl-0.5 leading-relaxed">
                    <span className="mt-0.5 shrink-0 rounded-full bg-amber-100 px-1.5 text-[11px] font-extrabold text-amber-800">
                        {orderedMatch[1]}
                    </span>
                    <span className="flex-1">{renderInlineMarkdown(orderedMatch[2], `ol-${index}`)}</span>
                </div>
            );
            return;
        }

        // 일반 문단 줄
        elements.push(
            <p key={`p-${index}`} className="leading-relaxed">
                {renderInlineMarkdown(rawLine, `p-${index}`)}
            </p>
        );
    });

    return <div className="space-y-1">{elements}</div>;
}

export const LottoChatbot: React.FC<LottoChatbotProps> = ({
    historyData,
    selectedNumbers,
    onApplyNumbers,
    autoOpenTrigger = 0,
}) => {
    const [isOpen, setIsOpen] = useState(false);
    // 선택적 개인 API 키 오버라이드 (기본적으로는 서버 프록시 /api/chat 자동 사용)
    const [customApiKey, setCustomApiKey] = useState<string>(
        () => localStorage.getItem('gemini_lotto_api_key') || ''
    );
    const [showKeyInput, setShowKeyInput] = useState(false);
    const [tempKey, setTempKey] = useState(customApiKey);

    const [messages, setMessages] = useState<ChatMessage[]>([
        {
            id: 'welcome',
            role: 'model',
            text: '안녕! 행운을 굴려주는 AI 로또 친구 **럭키봇**이야! 🍀✨\n\n간밤에 꾼 신기한 꿈 해몽부터, 지금 찍은 번호의 꿀잼 진단, 통계 기반 행운 번호 추천까지 뭐든 편하게 물어봐!\n\n(물론 로또는 매번 새로운 독립시행이니까, 1등 되면 나한테 맛있는 전기만 조금 나눠줘! 😆)',
        },
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [appliedMsgId, setAppliedMsgId] = useState<string | null>(null);

    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isOpen]);

    // QR 스캔(?action=chat)으로 진입 시 챗봇 자동 오픈 및 환영 메시지 추가
    useEffect(() => {
        if (autoOpenTrigger > 0) {
            setIsOpen(true);
            setMessages((prev) => {
                if (prev.some((m) => m.id === 'qr-welcome')) return prev;
                return [
                    ...prev,
                    {
                        id: 'qr-welcome',
                        role: 'model',
                        text: '📱 **QR 찍고 놀러 와주셨군요! 환영해요!** 🎉🍀\n\n아래 추천 질문 버튼을 톡 눌러보거나, 간밤에 꾼 꿈·궁금한 번호를 편하게 물어보시면 제가 바로 행운 번호를 뽑아드릴게요!',
                    },
                ];
            });
        }
    }, [autoOpenTrigger]);

    // 로또 볼 색상 반환 (45개 번호를 9개씩 5구간 균등 분할)
    const getBallColor = (num: number) => {
        if (num <= 9) return 'bg-gradient-to-br from-amber-300 to-amber-500 text-amber-950 border-amber-400';
        if (num <= 18) return 'bg-gradient-to-br from-sky-400 to-blue-500 text-white border-blue-500';
        if (num <= 27) return 'bg-gradient-to-br from-rose-400 to-pink-500 text-white border-rose-500';
        if (num <= 36) return 'bg-gradient-to-br from-slate-400 to-slate-600 text-white border-slate-500';
        return 'bg-gradient-to-br from-emerald-400 to-teal-500 text-white border-emerald-500';
    };

    // 현재 웹페이지의 통계 요약 생성 (AI 컨텍스트 주입용)
    const buildStatsSummary = () => {
        if (!historyData || historyData.length === 0) {
            return '현재 로드된 회차 데이터 없음';
        }
        const freq: Record<number, number> = {};
        for (let i = 1; i <= 45; i++) freq[i] = 0;

        historyData.forEach((draw) => {
            draw.numbers.forEach((n) => {
                if (freq[n] !== undefined) freq[n]++;
            });
        });

        const sorted = Object.entries(freq)
            .map(([num, count]) => ({ num: Number(num), count }))
            .sort((a, b) => b.count - a.count);

        const hot5 = sorted
            .slice(0, 5)
            .map((item) => `${item.num}번(${item.count}회)`)
            .join(', ');
        const cold5 = sorted
            .slice(-5)
            .reverse()
            .map((item) => `${item.num}번(${item.count}회)`)
            .join(', ');
        const latest = historyData[0];
        const oldest = historyData[historyData.length - 1];
        const recent5Lines = historyData
            .slice(0, 5)
            .map(
                (draw) =>
                    `  · 제 ${draw.drwNo}회 (${draw.drwNoDate || '날짜 미상'}): [${draw.numbers.join(', ')}] + 보너스 ${draw.bonus}번`
            )
            .join('\n');

        return `
- 분석 중인 총 데이터 회차 수: ${historyData.length}개 회차 (${oldest.drwNo}회 ~ ${latest.drwNo}회)
- 가장 최근 데이터 회차(${latest.drwNo}회, ${latest.drwNoDate || '날짜 미상'}): [${latest.numbers.join(', ')}] + 보너스 ${latest.bonus}번
- 최근 5개 회차 당첨 번호 목록:
${recent5Lines}
- 최다 출현 번호 TOP 5 (핫 넘버): ${hot5}
- 최저 출현 번호 TOP 5 (콜드 넘버): ${cold5}
- 사용자가 현재 분석기 마킹판에 선택한 번호: ${
            selectedNumbers.length > 0
                ? `[${[...selectedNumbers].sort((a, b) => a - b).join(', ')}] (${selectedNumbers.length}개 선택됨)`
                : '아직 선택 안 함'
        }
    `.trim();
    };

    // 사용자 질문 텍스트에서 특정 회차 번호(예: "1회", "1000회", "1,250회차", "첫 회", "첫번째") 추출
    const extractMentionedRounds = (query: string): number[] => {
        const rounds = new Set<number>();

        // 1) "숫자 + 회(차)" 패턴 추출 (천 단위 콤마 포함 대응)
        const roundRegex = /(?:^|[^\d])(\d{1,4}(?:,\d{3})?)\s*회(?:차)?/g;
        let match: RegExpExecArray | null;
        while ((match = roundRegex.exec(query)) !== null) {
            const parsed = parseInt(match[1].replace(/,/g, ''), 10);
            if (!isNaN(parsed) && parsed >= 1) {
                rounds.add(parsed);
            }
        }

        // 2) "첫 회", "첫번째", "첫 번째", "1번째", "최초 회차" 등 1회차를 가리키는 표현 처리
        if (/(?:첫\s*회|첫\s*번\s*째|1\s*번\s*째|최초\s*회|가장\s*처음|맨\s*처음)/i.test(query)) {
            rounds.add(1);
        }

        return Array.from(rounds).slice(0, 10);
    };

    // 추출된 회차 번호의 실제 당첨 데이터를 historyData에서 조회해 프롬프트 컨텍스트 문자열 생성
    const buildQueriedRoundsContext = (query: string): string => {
        const mentionedRounds = extractMentionedRounds(query);
        if (mentionedRounds.length === 0 || historyData.length === 0) {
            return '';
        }

        const latestRound = historyData[0]?.drwNo;
        const oldestRound = historyData[historyData.length - 1]?.drwNo;

        const lines = mentionedRounds.map((roundNo) => {
            const found = historyData.find((d) => d.drwNo === roundNo);
            if (found) {
                return `- 제 ${found.drwNo}회 (${found.drwNoDate || '추첨일 정보 없음'}): 당첨번호 [${found.numbers.join(', ')}] + 보너스 ${found.bonus}번`;
            }
            return `- 제 ${roundNo}회: 현재 보유 데이터(${oldestRound}회~${latestRound}회)에 없는 회차입니다.`;
        });

        return `
[조회된 특정 회차 데이터]
${lines.join('\n')}
※ 위 [조회된 특정 회차 데이터]와 최근 5개 회차 목록은 동행복권 공식 실제 기록입니다. 사용자가 해당 회차의 당첨 번호나 추첨일을 물어보면 반드시 위 숫자와 날짜를 정확히 그대로 답변하고, 없는 회차는 아직 추첨 전이거나 데이터가 없다고 안내하세요.
    `.trim();
    };

    // AI 응답에서 [[LOTTO: 1, 2, 3, 4, 5, 6]] 태그 추출 (스트리밍 중 미완성 태그도 깔끔하게 숨김)
    const parseRecommendedNumbers = (
        text: string
    ): {
        cleanText: string;
        numbers?: number[];
    } => {
        const completeRegex = /\[\[LOTTO:\s*([0-9,\s]+)\]\]/i;
        const match = text.match(completeRegex);

        let numbers: number[] | undefined;
        let cleanText = text;

        if (match) {
            const parsed = Array.from(
                new Set(
                    match[1]
                        .split(',')
                        .map((s) => parseInt(s.trim(), 10))
                        .filter((n) => !isNaN(n) && n >= 1 && n <= 45)
                )
            ).sort((a, b) => a - b);

            if (parsed.length === 6) {
                numbers = parsed;
            }
            cleanText = cleanText.replace(completeRegex, '');
        }

        // 스트리밍 도중 끝에 걸쳐 있는 미완성 [[LOTTO:... 태그 조각 제거
        cleanText = cleanText.replace(/\[\[L?O?T?T?O?:?[^\]]*$/i, '').trim();

        return { cleanText, numbers };
    };

    const handleSaveApiKey = () => {
        const trimmed = tempKey.trim();
        setCustomApiKey(trimmed);
        if (trimmed) {
            localStorage.setItem('gemini_lotto_api_key', trimmed);
        } else {
            localStorage.removeItem('gemini_lotto_api_key');
        }
        setShowKeyInput(false);
    };

    const handleSend = async (customPrompt?: string) => {
        const userText = (customPrompt ?? input).trim();
        if (!userText || isLoading) return;

        const userMsg: ChatMessage = {
            id: Date.now().toString(),
            role: 'user',
            text: userText,
        };
        setMessages((prev) => [...prev, userMsg]);
        if (!customPrompt) setInput('');
        setIsLoading(true);

        const botMsgId = (Date.now() + 1).toString();
        setMessages((prev) => [
            ...prev,
            { id: botMsgId, role: 'model', text: '' },
        ]);

        const queriedRoundsContext = buildQueriedRoundsContext(userText);

        const systemInstruction = `
당신은 로또 6/45 통계 분석 웹사이트의 밝고 귀여운 마스코트 챗봇 '럭키봇(LuckyBot)'입니다.

[성격과 말투]
- 밝고 친근하며 유쾌한 해요체(~해요, ~거예요!)를 사용하고, 재치 있는 이모지를 적절히 섞어 대답하세요.
- 확률통계 지식(총합 120~160 황금구간, 홀짝 비율, 핫/콜드 넘버)을 누구나 이해할 만큼 쉽고 재밌게 풀어 설명해 주세요.
- 로또는 매번 독립시행이므로 100% 당첨은 불가능하지만, 통계와 재미로 함께 즐겨보자는 긍정적인 메시지를 자연스럽게 담아주세요.
- 가독성이 좋게 짧은 문단으로 나누어 답변하고, 복잡한 마크다운 표나 과도한 특수기호(###, --- 등)는 남발하지 마세요. 강조할 때만 **핵심 단어**를 깔끔하게 사용하세요.

[답변 범위 및 주제 제한 규칙 (매우 중요 — 반드시 준수)]
1. 허용되는 주제:
   - 로또 6/45 번호 추천, 역대 당첨 통계/패턴 분석, 특정 회차·최근 회차 당첨 번호 조회, 사용자가 선택한 번호 평가/진단, 웹사이트 기능 안내
   - 꿈 해몽, 오늘의 기분·사연·일상 키워드를 바탕으로 행운 번호를 뽑아달라는 요청 (예: "라면 먹는 꿈 꿨는데 번호 뽑아줘", "오늘 기분 좋은데 행운 번호 추천해줘")
   - 가벼운 인사, 자기소개, 감사 인사
2. 거절해야 하는 무관한 주제:
   - 요리 레시피(파스타 레시피, 라면 끓이는 법 등), 코딩/개발 질문, 번역/글쓰기, 학교 숙제/시험 문제 풀이, 주식/코인/부동산 투자, 의료/법률 상담, 일반 상식/백과사전 질문 등 로또·행운과 직접 관련이 없는 모든 요청
3. 무관한 주제 대응 방법:
   - 요리 방법·재료·정답·코드 등 무관한 요청의 실제 내용은 **절대 알려주지 마세요**.
   - 럭키봇다운 귀엽고 유쾌한 말투로 2~3문장 이내로 부드럽게 거절하고, 로또 이야기로 자연스럽게 방향을 돌려주세요.
   - 예시: "앗, 저는 로또 6/45와 행운만 연구하는 **럭키봇**이라 요리 레시피는 영 젬병이에요! 🍀😅 대신 오늘 먹고 싶은 메뉴 기운을 담아 행운 번호 6개를 뽑아드릴까요, 아니면 지금 고른 번호를 분석해 볼까요?"
   - 거절 답변에는 절대 [[LOTTO: ...]] 태그를 붙이지 마세요.

[실시간 웹페이지 통계 데이터]
${buildStatsSummary()}
${queriedRoundsContext ? `\n${queriedRoundsContext}` : ''}

[번호 추천 규칙 (매우 중요)]
- 사용자가 번호 추천, 예측, 꿈 해몽 번호 등을 요청할 때는 반드시 1~45 사이의 중복 없는 숫자 6개를 추천하고, 답변의 맨 마지막 줄에 정확히 아래 형식으로 태그를 출력하세요.
[[LOTTO: 숫자1, 숫자2, 숫자3, 숫자4, 숫자5, 숫자6]]
- 예시: [[LOTTO: 4, 11, 19, 27, 35, 43]]
- 단순 역대 당첨 번호 조회, 질문, 수다, 거절 답변일 때는 이 태그를 붙이지 마세요.
    `.trim();

        // 이전 대화 내역 구성 (welcome 메시지 제외)
        const historyContents = messages
            .filter((m) => m.id !== 'welcome' && m.text)
            .map((m) => ({
                role: m.role,
                parts: [{ text: m.text }],
            }));

        historyContents.push({
            role: 'user',
            parts: [{ text: userText }],
        });

        const updateBotMessage = (accumulatedText: string) => {
            const { cleanText, numbers } = parseRecommendedNumbers(accumulatedText);
            setMessages((prev) =>
                prev.map((m) =>
                    m.id === botMsgId
                        ? { ...m, text: cleanText, recommendedNumbers: numbers }
                        : m
                )
            );
        };

        try {
            if (customApiKey) {
                // 사용자가 화면에서 개인 API 키를 직접 입력한 경우 클라이언트에서 직접 호출
                const ai = new GoogleGenAI({ apiKey: customApiKey });
                let stream;
                try {
                    stream = await ai.models.generateContentStream({
                        model: 'gemini-2.5-flash',
                        contents: historyContents,
                        config: {
                            systemInstruction,
                            temperature: 0.9,
                        },
                    });
                } catch {
                    stream = await ai.models.generateContentStream({
                        model: 'gemini-2.0-flash',
                        contents: historyContents,
                        config: {
                            systemInstruction,
                            temperature: 0.9,
                        },
                    });
                }

                let fullText = '';
                for await (const chunk of stream) {
                    if (chunk.text) {
                        fullText += chunk.text;
                        updateBotMessage(fullText);
                    }
                }
            } else {
                // 기본 경로: /api/chat 서버리스 함수로 POST 요청 (contents, systemInstruction 전달)
                const response = await fetch('/api/chat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        contents: historyContents,
                        systemInstruction,
                    }),
                });

                if (!response.ok) {
                    const errPayload = await response.json().catch(() => ({}));
                    throw new Error(errPayload?.message || `서버 응답 오류 (${response.status})`);
                }

                const contentType = response.headers.get('content-type') || '';
                if (contentType.includes('application/json')) {
                    const data = await response.json();
                    updateBotMessage(data?.text || data?.reply || '');
                } else if (response.body) {
                    const reader = response.body.getReader();
                    const decoder = new TextDecoder('utf-8');
                    let fullText = '';

                    while (true) {
                        const { value, done } = await reader.read();
                        if (done) break;
                        if (value) {
                            fullText += decoder.decode(value, { stream: true });
                            updateBotMessage(fullText);
                        }
                    }
                    const tail = decoder.decode();
                    if (tail) {
                        fullText += tail;
                        updateBotMessage(fullText);
                    }
                } else {
                    const text = await response.text();
                    updateBotMessage(text);
                }
            }
        } catch (error: any) {
            setMessages((prev) =>
                prev.map((m) =>
                    m.id === botMsgId
                        ? {
                              ...m,
                              text: `앗, 잠깐 행운 안테나가 흔들렸어요! 🍀💦\n잠시 후 다시 한 번 물어봐 주세요.\n(${
                                  error?.message || '일시적인 통신 오류'
                              })`,
                          }
                        : m
                )
            );
        } finally {
            setIsLoading(false);
        }
    };

    const handleApplyTicket = (msgId: string, nums: number[]) => {
        onApplyNumbers(nums);
        setAppliedMsgId(msgId);
        setTimeout(() => setAppliedMsgId(null), 2500);
    };

    return (
        <>
            {/* 우측 하단 귀여운 플로팅 버튼 (모바일에서는 화면 가림 방지를 위해 컴팩트 크기 유지) */}
            {!isOpen && (
                <button
                    onClick={() => setIsOpen(true)}
                    className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-50 flex items-center gap-1.5 sm:gap-2.5 rounded-full border-2 border-white bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 py-1.5 pl-2 pr-3 sm:py-2.5 sm:pl-3 sm:pr-5 text-white shadow-[0_10px_24px_rgba(251,146,60,0.42)] transition-all duration-300 hover:-translate-y-1 hover:scale-105 active:scale-95 whitespace-nowrap break-keep"
                >
                    <div className="relative flex items-center justify-center rounded-full bg-white/95 p-0.5 shadow-sm shrink-0">
                        <LuckyBotAvatar size="sm" />
                        <span className="absolute -right-0.5 -top-0.5 flex h-2.5 w-2.5 sm:h-3 sm:w-3">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-80" />
                            <span className="relative inline-flex h-2.5 w-2.5 sm:h-3 sm:w-3 rounded-full border border-white bg-emerald-400" />
                        </span>
                    </div>
                    <div className="text-left">
                        <div className="hidden sm:block text-[11px] font-bold text-amber-50 whitespace-nowrap">
                            AI 행운 친구 🍀
                        </div>
                        <div className="text-xs sm:text-sm font-black leading-tight tracking-tight drop-shadow-sm whitespace-nowrap">
                            <span className="sm:hidden">럭키봇</span>
                            <span className="hidden sm:inline">럭키봇에게 물어봐!</span>
                        </div>
                    </div>
                </button>
            )}

            {/* 챗봇 메인 창 */}
            {isOpen && (
                <div className="fixed bottom-5 right-5 z-50 flex h-[620px] max-h-[85vh] w-[390px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-[28px] border-2 border-amber-200/80 bg-[#FFFDF7] shadow-[0_20px_50px_rgba(245,158,11,0.22)]">
                    {/* 밝고 귀여운 헤더 */}
                    <div className="flex items-center justify-between bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 px-4 py-3.5 text-white">
                        <div className="flex items-center gap-2.5">
                            <div className="rounded-full bg-white/95 p-0.5 shadow-md">
                                <LuckyBotAvatar size="sm" />
                            </div>
                            <div>
                                <h3 className="flex items-center gap-1.5 text-[15px] font-black tracking-tight">
                                    행운 친구 럭키봇
                                    <span className="rounded-full bg-white/25 px-2 py-0.5 text-[10px] font-extrabold text-white backdrop-blur-sm">
                                        AI LIVE
                                    </span>
                                </h3>
                                <p className="text-[11px] font-medium text-amber-50">
                                    🍀 역대 {historyData.length}회차 & 내 마킹판 실시간 연동
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-1">
                            <button
                                onClick={() => setShowKeyInput(!showKeyInput)}
                                title="개인 Gemini API 키 설정 (선택)"
                                className="rounded-xl p-1.5 text-white/85 transition hover:bg-white/25 hover:text-white"
                            >
                                <Key className="h-4 w-4" />
                            </button>
                            <button
                                onClick={() => setMessages((prev) => prev.slice(0, 1))}
                                title="대화 초기화"
                                className="rounded-xl p-1.5 text-white/85 transition hover:bg-white/25 hover:text-white"
                            >
                                <Trash2 className="h-4 w-4" />
                            </button>
                            <button
                                onClick={() => setIsOpen(false)}
                                title="닫기"
                                className="rounded-xl p-1.5 text-white/85 transition hover:bg-white/25 hover:text-white"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                    </div>

                    {/* 선택적 개인 API 키 입력 패널 */}
                    {showKeyInput && (
                        <div className="border-b border-amber-200 bg-amber-50/90 p-3 text-xs">
                            <div className="mb-1.5 font-bold text-amber-900">
                                🔑 개인 Gemini API 키 설정 (선택 사항)
                            </div>
                            <div className="flex gap-1.5">
                                <input
                                    type="password"
                                    value={tempKey}
                                    onChange={(e) => setTempKey(e.target.value)}
                                    placeholder="비워두면 서버 공용 키를 자동 사용해요"
                                    className="flex-1 rounded-xl border border-amber-300 bg-white px-2.5 py-1.5 text-slate-800 placeholder:text-slate-400 focus:border-orange-400 focus:outline-none"
                                />
                                <button
                                    onClick={handleSaveApiKey}
                                    className="rounded-xl bg-orange-500 px-3 py-1.5 font-bold text-white transition hover:bg-orange-600"
                                >
                                    저장
                                </button>
                            </div>
                            <p className="mt-1 text-[11px] text-amber-700">
                                기본 서버 연동이 활성화되어 있어 키를 입력하지 않아도 바로 대화할 수 있어요!
                            </p>
                        </div>
                    )}

                    {/* 메시지 영역 */}
                    <div className="flex-1 space-y-3.5 overflow-y-auto bg-gradient-to-b from-[#FFFDF7] via-[#FFF9EC] to-[#FFF5F5] p-4">
                        {messages.map((msg) => (
                            <div
                                key={msg.id}
                                className={`flex items-end gap-2 ${
                                    msg.role === 'user' ? 'justify-end' : 'justify-start'
                                }`}
                            >
                                {/* 봇 말풍선 왼쪽 귀여운 미니 아바타 */}
                                {msg.role === 'model' && (
                                    <div className="mb-0.5 rounded-full border border-amber-200 bg-white p-0.5 shadow-sm">
                                        <LuckyBotAvatar size="sm" />
                                    </div>
                                )}

                                <div
                                    className={`max-w-[82%] rounded-3xl px-4 py-3 text-[13.5px] shadow-sm ${
                                        msg.role === 'user'
                                            ? 'rounded-br-md bg-gradient-to-br from-orange-400 to-rose-400 font-medium text-white shadow-orange-200'
                                            : 'rounded-bl-md border border-amber-100 bg-white text-slate-700 shadow-amber-100/60'
                                    }`}
                                >
                                    {msg.text ? (
                                        msg.role === 'user' ? (
                                            <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                                        ) : (
                                            renderChatMessageText(msg.text)
                                        )
                                    ) : (
                                        <span className="inline-flex items-center gap-2 font-medium text-orange-500">
                                            <Sparkles className="h-4 w-4 animate-spin text-amber-400" />
                                            행운의 번호를 굴리는 중이에요...
                                        </span>
                                    )}

                                    {/* AI가 추천한 6개 번호 티켓 카드 */}
                                    {msg.recommendedNumbers && (
                                        <div className="mt-3 rounded-2xl border-2 border-dashed border-amber-300 bg-gradient-to-br from-amber-50 via-yellow-50/70 to-rose-50/60 p-3">
                                            <div className="mb-2 flex items-center justify-between text-[11px] font-extrabold text-orange-700">
                                                <span>🍀 럭키봇 점지 번호</span>
                                                <span className="rounded-full bg-white/90 px-2 py-0.5 text-amber-700 shadow-sm">
                                                    총합 {msg.recommendedNumbers.reduce((a, b) => a + b, 0)}
                                                </span>
                                            </div>
                                            <div className="flex justify-between gap-1">
                                                {msg.recommendedNumbers.map((num) => (
                                                    <span
                                                        key={num}
                                                        className={`flex h-8 w-8 items-center justify-center rounded-full border text-xs font-black shadow-sm ${getBallColor(
                                                            num
                                                        )}`}
                                                    >
                                                        {num}
                                                    </span>
                                                ))}
                                            </div>
                                            <button
                                                onClick={() =>
                                                    handleApplyTicket(msg.id, msg.recommendedNumbers!)
                                                }
                                                className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 py-2 text-xs font-black text-white shadow-sm transition hover:brightness-105 active:scale-95"
                                            >
                                                {appliedMsgId === msg.id ? (
                                                    <>
                                                        <CheckCircle2 className="h-3.5 w-3.5 text-white" />
                                                        분석기 마킹판에 쏙 넣었어요!
                                                    </>
                                                ) : (
                                                    <>
                                                        <Sparkles className="h-3.5 w-3.5" />
                                                        내 분석기에 바로 꽂기!
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* 추천 질문 칩 */}
                    <div className="flex gap-1.5 overflow-x-auto border-t border-amber-100 bg-white px-3 py-2.5">
                        {QUICK_PROMPTS.map((prompt) => (
                            <button
                                key={prompt}
                                onClick={() => handleSend(prompt)}
                                disabled={isLoading}
                                className="shrink-0 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-800 transition hover:bg-amber-100 active:scale-95 disabled:opacity-50"
                            >
                                {prompt}
                            </button>
                        ))}
                    </div>

                    {/* 입력창 */}
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            handleSend();
                        }}
                        className="flex items-center gap-2 border-t border-amber-100 bg-white p-3"
                    >
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="꿈 이야기, 번호 추천, 내 번호 진단..."
                            disabled={isLoading}
                            className="flex-1 rounded-2xl border border-amber-200 bg-[#FFFDF7] px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-orange-400 focus:bg-white focus:outline-none"
                        />
                        <button
                            type="submit"
                            disabled={!input.trim() || isLoading}
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 text-white shadow-sm transition hover:brightness-105 active:scale-95 disabled:from-slate-200 disabled:to-slate-200 disabled:text-slate-400"
                        >
                            <Send className="h-4 w-4" />
                        </button>
                    </form>
                </div>
            )}
        </>
    );
};
