import React, { useState, useMemo } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  X,
  Copy,
  Check,
  Maximize2,
  Minimize2,
  Sparkles,
  Ticket,
  Bot,
  Play,
  QrCode,
} from 'lucide-react';

export type QrMode = 'lucky' | 'ticket' | 'chat';

interface QrShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: QrMode;
  ticketNumbers: number[];
  ticketScore?: number;
  ticketGrade?: string;
  ticketGradeEmoji?: string;
  onPreviewAction: (mode: QrMode, numbers: number[]) => void;
  onToast: (msg: string) => void;
}

// 9개씩 5구간 균등 분할 로또 볼 색상 (App.tsx와 통일)
const getMiniBallClass = (num: number) => {
  if (num <= 9) return 'bg-gradient-to-br from-amber-300 to-amber-500 text-amber-950 border-amber-400';
  if (num <= 18) return 'bg-gradient-to-br from-sky-400 to-blue-500 text-white border-blue-500';
  if (num <= 27) return 'bg-gradient-to-br from-rose-400 to-pink-500 text-white border-rose-500';
  if (num <= 36) return 'bg-gradient-to-br from-slate-400 to-slate-600 text-white border-slate-500';
  return 'bg-gradient-to-br from-emerald-400 to-teal-500 text-white border-emerald-500';
};

export const QrShareModal: React.FC<QrShareModalProps> = ({
  isOpen,
  onClose,
  initialMode = 'lucky',
  ticketNumbers,
  ticketScore,
  ticketGrade,
  ticketGradeEmoji,
  onPreviewAction,
  onToast,
}) => {
  const [mode, setMode] = useState<QrMode>(initialMode);
  const [isLargeView, setIsLargeView] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  // 모달이 열릴 때 전달받은 초기 탭 동기화
  React.useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setIsLargeView(false);
    }
  }, [isOpen, initialMode]);

  const sortedTicket = useMemo(
    () => [...ticketNumbers].sort((a, b) => a - b),
    [ticketNumbers]
  );

  // 현재 접속 중인 사이트 도메인 기준으로 QR 대상 URL 생성
  const qrUrl = useMemo(() => {
    const base =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : 'https://lotto.vercel.app/';

    if (mode === 'lucky') {
      return `${base}?action=lucky`;
    }
    if (mode === 'chat') {
      return `${base}?action=chat`;
    }
    const numsParam =
      sortedTicket.length === 6 ? sortedTicket.join(',') : '7,12,19,28,34,41';
    return `${base}?nums=${numsParam}`;
  }, [mode, sortedTicket]);

  if (!isOpen) return null;

  const isLocalhost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1');

  const handleCopyLink = () => {
    navigator.clipboard.writeText(qrUrl);
    setCopiedUrl(true);
    onToast('🔗 QR 접속 링크가 클립보드에 복사됐어요!');
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const modeMeta = {
    lucky: {
      title: '🎰 QR 즉석 행운 번호 추첨',
      subtitle: 'QR을 스캔하면 스마트폰에서 나만의 행운 번호 6개가 즉석에서 추첨돼요!',
      tip: '💡 친구나 가족과 함께 QR을 스캔해 누가 더 높은 통계 등급(S~D)이 나오는지 겨뤄보세요! 🏆',
      accent: 'from-amber-400 via-orange-400 to-rose-400',
      badge: '인기 기능 ✨',
    },
    ticket: {
      title: '🎟️ 내 행운 번호 로또 티켓 공유',
      subtitle: 'QR을 스캔하면 지금 화면의 6개 번호가 상대방 분석기 마킹판에 바로 세팅돼요!',
      tip: '💡 내가 고른 행운 조합이나 AI 추천 번호를 지인에게 티켓처럼 간편하게 공유해 보세요!',
      accent: 'from-sky-400 via-blue-500 to-indigo-500',
      badge: '번호 티켓 공유',
    },
    chat: {
      title: '🤖 AI 럭키봇 바로 연결',
      subtitle: 'QR을 스캔해 접속하면 AI 행운 친구 럭키봇 채팅창이 자동으로 열려요!',
      tip: '💡 꿈 해몽 번호 추천부터 내가 고른 번호 통계 진단까지 모바일에서 바로 대화해 보세요!',
      accent: 'from-emerald-400 via-teal-500 to-cyan-500',
      badge: 'AI 챗봇',
    },
  }[mode];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className={`relative w-full overflow-hidden rounded-[32px] border-2 border-amber-200/80 bg-[#FFFDF7] shadow-2xl transition-all duration-300 ${
          isLargeView ? 'max-w-2xl' : 'max-w-lg'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* 상단 헤더 */}
        <div
          className={`flex items-center justify-between bg-gradient-to-r ${modeMeta.accent} px-5 py-4 text-white`}
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/25 backdrop-blur-sm">
              <QrCode className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black tracking-tight">QR 코드 공유</h3>
                <span className="rounded-full bg-white/25 px-2 py-0.5 text-[10px] font-extrabold">
                  {modeMeta.badge}
                </span>
              </div>
              <p className="text-xs font-medium text-white/90">
                스마트폰 카메라로 스캔하면 바로 연결돼요!
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setIsLargeView((v) => !v)}
              title={isLargeView ? '기본 크기로 보기' : 'QR 크게 보기'}
              className="flex items-center gap-1 rounded-xl bg-white/20 px-2.5 py-1.5 text-xs font-extrabold text-white transition hover:bg-white/30"
            >
              {isLargeView ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">기본 크기</span>
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">크게 보기</span>
                </>
              )}
            </button>
            <button
              onClick={onClose}
              title="닫기"
              className="rounded-xl p-1.5 text-white/90 transition hover:bg-white/25 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* QR 모드 전환 탭 */}
        <div className="grid grid-cols-3 gap-1.5 border-b border-amber-100 bg-white px-3 sm:px-4 py-2.5 sm:py-3">
          <button
            onClick={() => setMode('lucky')}
            className={`flex items-center justify-center gap-1 sm:gap-1.5 rounded-2xl py-2.5 px-1.5 sm:px-2 text-[11px] sm:text-xs font-black transition whitespace-nowrap break-keep ${
              mode === 'lucky'
                ? 'bg-amber-100 text-amber-900 ring-2 ring-amber-300'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Sparkles className="max-[400px]:hidden h-3.5 w-3.5 text-orange-500 shrink-0" />
            <span>즉석 행운추첨</span>
          </button>
          <button
            onClick={() => setMode('ticket')}
            className={`flex items-center justify-center gap-1 sm:gap-1.5 rounded-2xl py-2.5 px-1.5 sm:px-2 text-[11px] sm:text-xs font-black transition whitespace-nowrap break-keep ${
              mode === 'ticket'
                ? 'bg-sky-100 text-sky-900 ring-2 ring-sky-300'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Ticket className="max-[400px]:hidden h-3.5 w-3.5 text-sky-600 shrink-0" />
            <span>내 번호 티켓</span>
          </button>
          <button
            onClick={() => setMode('chat')}
            className={`flex items-center justify-center gap-1 sm:gap-1.5 rounded-2xl py-2.5 px-1.5 sm:px-2 text-[11px] sm:text-xs font-black transition whitespace-nowrap break-keep ${
              mode === 'chat'
                ? 'bg-emerald-100 text-emerald-900 ring-2 ring-emerald-300'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Bot className="max-[400px]:hidden h-3.5 w-3.5 text-emerald-600 shrink-0" />
            <span>럭키봇 연결</span>
          </button>
        </div>

        {/* 본문: QR 티켓 카드 */}
        <div className="p-5 sm:p-6 text-center space-y-4 max-h-[72vh] overflow-y-auto">
          <div>
            <h4 className="text-lg font-black text-slate-900">{modeMeta.title}</h4>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">{modeMeta.subtitle}</p>
          </div>

          {/* 실제 종이 로또 티켓 느낌의 화이트 QR 프레임 */}
          <div className="mx-auto inline-flex flex-col items-center rounded-[28px] border-2 border-dashed border-amber-300 bg-white p-5 shadow-[0_12px_32px_rgba(245,158,11,0.12)]">
            {/* 내 번호 티켓 모드일 때 6개 볼 미리보기 표시 */}
            {mode === 'ticket' && (
              <div className="mb-4 w-full border-b border-dashed border-amber-200 pb-3.5">
                <div className="mb-2 flex items-center justify-between gap-3 text-[11px] font-extrabold text-slate-500">
                  <span>🍀 공유할 로또 티켓</span>
                  {ticketScore !== undefined && ticketGrade && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-800">
                      {ticketGradeEmoji} {ticketScore}점 ({ticketGrade}등급)
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-center gap-1.5">
                  {(sortedTicket.length === 6 ? sortedTicket : [7, 12, 19, 28, 34, 41]).map(
                    (num) => (
                      <span
                        key={num}
                        className={`font-num flex h-9 w-9 items-center justify-center rounded-full border text-xs font-black shadow-sm ${getMiniBallClass(
                          num
                        )}`}
                      >
                        {num}
                      </span>
                    )
                  )}
                </div>
              </div>
            )}

            {/* 고대비 SVG QR 코드 */}
            <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-100">
              <QRCodeSVG
                value={qrUrl}
                size={isLargeView ? 300 : 210}
                level="M"
                bgColor="#FFFFFF"
                fgColor="#0F172A"
              />
            </div>

            <div className="mt-3 text-xs font-extrabold text-slate-700">
              📷 스마트폰 기본 카메라로 QR을 비춰주세요!
            </div>
            <div className="mt-1 max-w-[260px] truncate text-[11px] font-medium text-slate-400">
              {qrUrl}
            </div>
          </div>

          {/* localhost 경고 안내 */}
          {isLocalhost && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-[11px] font-bold text-rose-700">
              ⚠️ 현재 로컬 주소(localhost)예요! 다른 기기에서 스캔하려면 배포된 웹 주소에서 QR을 열어주세요.
            </div>
          )}

          {/* 활용 안내 카드 */}
          <div className="rounded-2xl border border-amber-200/70 bg-amber-50/90 px-4 py-2.5 text-xs font-bold text-amber-900 text-left leading-relaxed">
            {modeMeta.tip}
          </div>

          {/* 하단 액션 버튼들 */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              onClick={handleCopyLink}
              className="flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-extrabold text-slate-700 shadow-xs transition hover:bg-slate-50 active:scale-95"
            >
              {copiedUrl ? (
                <>
                  <Check className="h-4 w-4 text-emerald-500" />
                  <span>링크 복사됨!</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 text-slate-500" />
                  <span>접속 링크 복사</span>
                </>
              )}
            </button>

            <button
              onClick={() => {
                onClose();
                onPreviewAction(
                  mode,
                  sortedTicket.length === 6 ? sortedTicket : [7, 12, 19, 28, 34, 41]
                );
              }}
              className={`flex items-center gap-1.5 rounded-2xl bg-gradient-to-r ${modeMeta.accent} px-4 py-2.5 text-xs font-black text-white shadow-sm transition hover:brightness-105 active:scale-95`}
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>스캔 화면 미리보기</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
