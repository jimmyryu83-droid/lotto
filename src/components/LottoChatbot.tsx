import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI } from '@google/genai';
import {
    MessageCircle,
    X,
    Send,
    Sparkles,
    Key,
    CheckCircle2,
    Bot,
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
}

interface ChatMessage {
    id: string;
    role: 'user' | 'model';
    text: string;
    recommendedNumbers?: number[];
}

const QUICK_PROMPTS = [
    '🔮 간밤에 꾼 꿈 해몽으로 번호 뽑아줘',
    '🔥 역대 통계 기반 1등 각 번호 추천!',
    '🧐 내가 지금 고른 번호 팩폭해줘',
    '❄️ 역대 가장 안 나온 불운의 번호는?',
];

export const LottoChatbot: React.FC<LottoChatbotProps> = ({
    historyData,
    selectedNumbers,
    onApplyNumbers,
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [apiKey, setApiKey] = useState<string>(
        () =>
            import.meta.env.VITE_GEMINI_API_KEY ||
            localStorage.getItem('gemini_lotto_api_key') ||
            ''
    );
    const [showKeyInput, setShowKeyInput] = useState(false);
    const [tempKey, setTempKey] = useState(apiKey);

    const [messages, setMessages] = useState<ChatMessage[]>([
        {
            id: 'welcome',
            role: 'model',
            text: '크흠! 슈퍼컴퓨터 회로가 타들어 가는 소리가 들리십니까? 🔮\n역대 로또 빅데이터와 우주의 기운을 동시에 읽는 AI 로또 도사 **럭키봇**입니다!\n\n간밤에 꾼 기묘한 꿈 이야기부터, 방금 찍으신 번호의 당첨 확률 팩폭까지 무엇이든 물어보십시오. (물론 로또는 독립시행이니 1등 당첨 시 제 서버 전기세 지원은 자율입니다 😎)',
        },
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [appliedMsgId, setAppliedMsgId] = useState<string | null>(null);

    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isOpen]);

    // 로또 공식 볼 색상 반환
    const getBallColor = (num: number) => {
        if (num <= 10) return 'bg-amber-400 text-slate-900 border-amber-500';
        if (num <= 20) return 'bg-blue-500 text-white border-blue-600';
        if (num <= 30) return 'bg-rose-500 text-white border-rose-600';
        if (num <= 40) return 'bg-slate-600 text-white border-slate-700';
        return 'bg-emerald-500 text-white border-emerald-600';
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

        return `
- 분석 중인 총 데이터 회차 수: ${historyData.length}개 회차
- 가장 최근 데이터 회차(${latest.drwNo}회): [${latest.numbers.join(', ')}] + 보너스 ${latest.bonus}번
- 최다 출현 번호 TOP 5 (핫 넘버): ${hot5}
- 최저 출현 번호 TOP 5 (콜드 넘버): ${cold5}
- 사용자가 현재 분석기 마킹판에 선택한 번호: ${selectedNumbers.length > 0
                ? `[${[...selectedNumbers].sort((a, b) => a - b).join(', ')}] (${selectedNumbers.length}개 선택됨)`
                : '아직 선택 안 함'
            }
    `.trim();
    };

    // AI 응답에서 [[LOTTO: 1, 2, 3, 4, 5, 6]] 태그 추출
    const parseRecommendedNumbers = (text: string): {
        cleanText: string;
        numbers?: number[];
    } => {
        const regex = /\[\[LOTTO:\s*([0-9,\s]+)\]\]/i;
        const match = text.match(regex);
        if (!match) return { cleanText: text };

        const parsed = Array.from(
            new Set(
                match[1]
                    .split(',')
                    .map((s) => parseInt(s.trim(), 10))
                    .filter((n) => !isNaN(n) && n >= 1 && n <= 45)
            )
        ).sort((a, b) => a - b);

        const cleanText = text.replace(regex, '').trim();
        return {
            cleanText,
            numbers: parsed.length === 6 ? parsed : undefined,
        };
    };

    const handleSaveApiKey = () => {
        const trimmed = tempKey.trim();
        setApiKey(trimmed);
        localStorage.setItem('gemini_lotto_api_key', trimmed);
        setShowKeyInput(false);
    };

    const handleSend = async (customPrompt?: string) => {
        const userText = (customPrompt ?? input).trim();
        if (!userText || isLoading) return;

        if (!apiKey) {
            setShowKeyInput(true);
            setMessages((prev) => [
                ...prev,
                {
                    id: Date.now().toString(),
                    role: 'model',
                    text: '잠깐! 제 수정구슬에 전원이 안 들어왔습니다. 🔌\n상단의 열쇠 아이콘(🔑)을 눌러 Gemini API 키를 먼저 입력해 주십시오!',
                },
            ]);
            return;
        }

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

        const systemInstruction = `
당신은 로또 6/45 통계 분석 웹사이트의 마스코트 챗봇 '럭키봇(LuckyBot)'입니다.
성격과 말투:
- 반은 냉철한 확률통계학 박사, 반은 유쾌하고 재치 넘치는 방구석 예언가 도사 컨셉입니다.
- 예능 프로그램 패널처럼 재치 있고 웃긴 비유, 촌철살인 팩폭, 유머러스한 리액션을 구사하세요. (예: "크흠, 제 GPU가 땀을 삐질삐질 흘리고 있습니다", "이 조합으로 1등 되시면 제 서버 전기세부터 좀 내주십시오!")
- 단, 로또는 수학적으로 독립시행이므로 100% 당첨 보장은 불가능하며 확률적 재미와 통계적 근거(총합 120~160 황금구간, 홀짝 비율, 핫/콜드 넘버 등)를 바탕으로 예측한다는 점을 유쾌하게 언급하세요.

실시간 웹페이지 통계 데이터:
${buildStatsSummary()}

번호 추천 규칙 (매우 중요):
- 사용자가 번호 추천, 예측, 꿈 해몽 번호 등을 요청할 때는 반드시 1~45 사이의 중복 없는 숫자 6개를 추천하고, 답변의 맨 마지막 줄에 정확히 아래 형식으로 태그를 출력하세요.
[[LOTTO: 숫자1, 숫자2, 숫자3, 숫자4, 숫자5, 숫자6]]
- 예시: [[LOTTO: 4, 11, 19, 27, 35, 43]]
- 번호 추천이 아닌 단순 질문/수다일 때는 이 태그를 붙이지 마세요.
    `.trim();

        try {
            const ai = new GoogleGenAI({ apiKey });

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

            let stream;
            try {
                stream = await ai.models.generateContentStream({
                    model: 'gemini-3.8-flash',
                    contents: historyContents,
                    config: {
                        systemInstruction,
                        temperature: 0.9,
                    },
                });
            } catch {
                // 계정/리전에 따라 gemini-2.5-flash로 자동 폴백
                stream = await ai.models.generateContentStream({
                    model: 'gemini-2.5-flash',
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
                    const { cleanText, numbers } = parseRecommendedNumbers(fullText);
                    setMessages((prev) =>
                        prev.map((m) =>
                            m.id === botMsgId
                                ? { ...m, text: cleanText, recommendedNumbers: numbers }
                                : m
                        )
                    );
                }
            }
        } catch (error: any) {
            setMessages((prev) =>
                prev.map((m) =>
                    m.id === botMsgId
                        ? {
                            ...m,
                            text: `앗, 우주 통신망에 노이즈가 발생했습니다! 🛸\nAPI 키가 올바른지 확인해 주십시오.\n(오류: ${error?.message || '알 수 없는 오류'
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
            {/* 우측 하단 플로팅 버튼 */}
            {!isOpen && (
                <button
                    onClick={() => setIsOpen(true)}
                    className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-full bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 px-5 py-3.5 text-white shadow-2xl transition-all duration-300 hover:scale-105 hover:shadow-purple-500/30 active:scale-95"
                >
                    <div className="relative">
                        <Bot className="h-6 w-6" />
                        <span className="absolute -right-1 -top-1 flex h-2.5 w-2.5">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-300 opacity-75"></span>
                            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-400"></span>
                        </span>
                    </div>
                    <div className="text-left">
                        <div className="text-xs font-medium text-purple-100">
                            AI 로또 도사
                        </div>
                        <div className="text-sm font-bold leading-tight">
                            럭키봇에게 물어보기
                        </div>
                    </div>
                </button>
            )}

            {/* 챗봇 메인 창 */}
            {isOpen && (
                <div className="fixed bottom-5 right-5 z-50 flex h-[620px] max-h-[85vh] w-[380px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
                    {/* 헤더 */}
                    <div className="flex items-center justify-between bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 px-4 py-3.5 text-white">
                        <div className="flex items-center gap-2.5">
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm">
                                <Bot className="h-5 w-5 text-amber-300" />
                            </div>
                            <div>
                                <h3 className="flex items-center gap-1.5 text-sm font-bold">
                                    로또 도사 럭키봇
                                    <span className="rounded-full bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200">
                                        Gemini AI
                                    </span>
                                </h3>
                                <p className="text-[11px] text-purple-100">
                                    역대 {historyData.length}회차 데이터 & 내 번호 실시간 연동 중
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-1">
                            <button
                                onClick={() => setShowKeyInput(!showKeyInput)}
                                title="Gemini API 키 설정"
                                className="rounded-lg p-1.5 text-white/80 transition hover:bg-white/20 hover:text-white"
                            >
                                <Key className="h-4 w-4" />
                            </button>
                            <button
                                onClick={() =>
                                    setMessages((prev) => prev.slice(0, 1))
                                }
                                title="대화 초기화"
                                className="rounded-lg p-1.5 text-white/80 transition hover:bg-white/20 hover:text-white"
                            >
                                <Trash2 className="h-4 w-4" />
                            </button>
                            <button
                                onClick={() => setIsOpen(false)}
                                title="닫기"
                                className="rounded-lg p-1.5 text-white/80 transition hover:bg-white/20 hover:text-white"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                    </div>

                    {/* API 키 입력 패널 */}
                    {showKeyInput && (
                        <div className="border-b border-amber-200 bg-amber-50 p-3 text-xs">
                            <div className="mb-1.5 font-semibold text-amber-900">
                                🔑 Google Gemini API 키 입력
                            </div>
                            <div className="flex gap-1.5">
                                <input
                                    type="password"
                                    value={tempKey}
                                    onChange={(e) => setTempKey(e.target.value)}
                                    placeholder="AIzaSy... 키 붙여넣기"
                                    className="flex-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-slate-800 focus:border-purple-500 focus:outline-none"
                                />
                                <button
                                    onClick={handleSaveApiKey}
                                    className="rounded-lg bg-purple-600 px-3 py-1.5 font-semibold text-white hover:bg-purple-700"
                                >
                                    저장
                                </button>
                            </div>
                            <p className="mt-1 text-[11px] text-amber-700">
                                브라우저 로컬 저장소에만 보관됩니다.
                            </p>
                        </div>
                    )}

                    {/* 메시지 영역 */}
                    <div className="flex-1 space-y-3.5 overflow-y-auto bg-slate-50 p-4">
                        {messages.map((msg) => (
                            <div
                                key={msg.id}
                                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'
                                    }`}
                            >
                                <div
                                    className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-sm ${msg.role === 'user'
                                            ? 'rounded-br-none bg-indigo-600 text-white'
                                            : 'rounded-bl-none border border-slate-200 bg-white text-slate-800'
                                        }`}
                                >
                                    {msg.text || (
                                        <span className="inline-flex items-center gap-1.5 text-slate-400">
                                            <Sparkles className="h-4 w-4 animate-spin text-purple-500" />
                                            우주의 확률과 통계를 계산하는 중...
                                        </span>
                                    )}

                                    {/* AI가 추천한 6개 번호 티켓 카드 */}
                                    {msg.recommendedNumbers && (
                                        <div className="mt-3 rounded-xl border border-purple-100 bg-gradient-to-br from-purple-50 to-indigo-50 p-3">
                                            <div className="mb-2 flex items-center justify-between text-[11px] font-bold text-purple-800">
                                                <span>🎰 럭키봇 점지 번호</span>
                                                <span>총합 {msg.recommendedNumbers.reduce((a, b) => a + b, 0)}</span>
                                            </div>
                                            <div className="flex justify-between gap-1">
                                                {msg.recommendedNumbers.map((num) => (
                                                    <span
                                                        key={num}
                                                        className={`flex h-8 w-8 items-center justify-center rounded-full border text-xs font-extrabold shadow-sm ${getBallColor(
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
                                                className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg bg-purple-600 py-1.5 text-xs font-bold text-white transition hover:bg-purple-700"
                                            >
                                                {appliedMsgId === msg.id ? (
                                                    <>
                                                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                                                        분석기 마킹판에 적용 완료!
                                                    </>
                                                ) : (
                                                    <>
                                                        <Sparkles className="h-3.5 w-3.5" />
                                                        내 분석기에 바로 꽂기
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
                    <div className="flex gap-1.5 overflow-x-auto border-t border-slate-100 bg-white px-3 py-2 scrollbar-none">
                        {QUICK_PROMPTS.map((prompt) => (
                            <button
                                key={prompt}
                                onClick={() => handleSend(prompt)}
                                disabled={isLoading}
                                className="shrink-0 rounded-full border border-purple-200 bg-purple-50 px-2.5 py-1 text-[11px] font-medium text-purple-700 transition hover:bg-purple-100 disabled:opacity-50"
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
                        className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
                    >
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="꿈 해몽, 번호 추천, 내 번호 팩폭 요청..."
                            disabled={isLoading}
                            className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-purple-500 focus:bg-white focus:outline-none"
                        />
                        <button
                            type="submit"
                            disabled={!input.trim() || isLoading}
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-600 text-white transition hover:bg-purple-700 disabled:bg-slate-300"
                        >
                            <Send className="h-4 w-4" />
                        </button>
                    </form>
                </div>
            )}
        </>
    );
};