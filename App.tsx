import React, { useState, useMemo, useEffect } from 'react';
import {
  Sparkles,
  BarChart3,
  History,
  CheckCircle2,
  RotateCcw,
  Copy,
  ArrowRight,
  ShieldAlert,
  Flame,
  Snowflake,
  Scale,
  Cpu,
  Search,
  TrendingUp,
  Info,
  Check,
  Sliders,
  Trophy,
  Filter,
  Layers,
  Shuffle,
  Loader2,
  Clover,
  ArrowUpDown,
  QrCode,
  X,
} from 'lucide-react';
import { LottoChatbot, LottoDrawRecord } from './src/components/LottoChatbot';
import { QrShareModal, QrMode } from './src/components/QrShareModal';
import rawLottoHistory from './src/data/lottoHistory.json';

/**
 * 로또 회차 데이터 타입 정의
 */
export interface LottoHistoryItem {
  round: number;
  date: string;
  numbers: number[];
  bonus: number;
  firstWinamnt?: number;
  firstPrzwnerCo?: number;
}

/**
 * 1. 오늘 날짜(또는 기준 시점) 기준으로 현재 최신 회차 번호를 자동 계산합니다.
 * - 로또 1회차: 2002년 12월 7일 20:45:00 KST (토요일 추첨)
 * - 매주 토요일 오후 8시 45분 이후 새로운 회차가 최신 회차로 집계됩니다.
 */
export function calculateLatestRound(targetDate = new Date()): number {
  const firstDrawTime = new Date('2002-12-07T20:45:00+09:00').getTime();
  const currentTime = targetDate.getTime();
  if (currentTime < firstDrawTime) return 1;
  const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;
  return 1 + Math.floor((currentTime - firstDrawTime) / ONE_WEEK_MS);
}

/**
 * 2. 프록시(/api/lotto)를 통해 동행복권 특정 회차 데이터를 안전하게 가져옵니다. (CORS 에러 방지)
 */
export async function fetchLottoRoundData(drwNo: number): Promise<LottoHistoryItem | null> {
  try {
    const res = await fetch(`/api/lotto?drwNo=${drwNo}`);
    if (!res.ok) return null;
    const data = await res.json();
    if (data && data.returnValue === 'success' && Array.isArray(data.numbers) && data.numbers.length === 6) {
      return {
        round: Number(data.round || data.drwNo),
        date: String(data.date || data.drwNoDate),
        numbers: data.numbers.map(Number),
        bonus: Number(data.bonus ?? data.bnusNo),
        firstWinamnt: data.firstWinamnt,
        firstPrzwnerCo: data.firstPrzwnerCo,
      };
    }
  } catch (err) {
    console.warn(`[동행복권 API] ${drwNo}회차 조회 실패:`, err);
  }
  return null;
}

// 동행복권 1회차~1253회차 전체 공식 당첨 번호 데이터셋 (history.xlsx 변환 JSON)
const LOTTO_HISTORY_DATA: LottoHistoryItem[] = rawLottoHistory as LottoHistoryItem[];

// 전체 회차 배열로부터 1~45번 공별 누적 출현 빈도수를 계산하는 헬퍼
const buildBallStatsFromHistory = (historyList: LottoHistoryItem[]): Record<number, number> => {
  const stats: Record<number, number> = {};
  for (let i = 1; i <= 45; i++) stats[i] = 0;
  historyList.forEach((item) => {
    item.numbers.forEach((n) => {
      if (stats[n] !== undefined) stats[n] += 1;
    });
  });
  return stats;
};

// 로또 공 색상 규정 헬퍼 (45개 번호를 9개씩 5개 색상 구간으로 균등 분할)
const getBallColorConfig = (num: number) => {
  if (num <= 9) {
    return {
      bg: 'bg-gradient-to-br from-amber-300 via-amber-400 to-amber-500',
      text: 'text-amber-950 font-black',
      border: 'border-amber-300',
      softBg: 'hover:bg-amber-50 hover:border-amber-300',
      dot: 'bg-amber-400',
      bar: 'bg-amber-400',
      name: '1~9 (노랑)',
    };
  } else if (num <= 18) {
    return {
      bg: 'bg-gradient-to-br from-sky-400 via-blue-500 to-blue-600',
      text: 'text-white font-black',
      border: 'border-sky-300',
      softBg: 'hover:bg-sky-50 hover:border-sky-300',
      dot: 'bg-sky-500',
      bar: 'bg-sky-500',
      name: '10~18 (파랑)',
    };
  } else if (num <= 27) {
    return {
      bg: 'bg-gradient-to-br from-rose-400 via-rose-500 to-pink-600',
      text: 'text-white font-black',
      border: 'border-rose-300',
      softBg: 'hover:bg-rose-50 hover:border-rose-300',
      dot: 'bg-rose-500',
      bar: 'bg-rose-500',
      name: '19~27 (빨강)',
    };
  } else if (num <= 36) {
    return {
      bg: 'bg-gradient-to-br from-slate-400 via-slate-500 to-slate-600',
      text: 'text-white font-black',
      border: 'border-slate-300',
      softBg: 'hover:bg-slate-100 hover:border-slate-300',
      dot: 'bg-slate-500',
      bar: 'bg-slate-500',
      name: '28~36 (회색)',
    };
  } else {
    return {
      bg: 'bg-gradient-to-br from-emerald-400 via-emerald-500 to-teal-600',
      text: 'text-white font-black',
      border: 'border-emerald-300',
      softBg: 'hover:bg-emerald-50 hover:border-emerald-300',
      dot: 'bg-emerald-500',
      bar: 'bg-emerald-500',
      name: '37~45 (초록)',
    };
  }
};

// 광택이 살아있는 귀여운 3D 로또 볼 컴포넌트 (responsive=true 시 좁은 화면에서도 6개 1줄 비율 자동 맞춤)
const LottoBall = ({
  number,
  size = 'md',
  isBonus = false,
  pulse = false,
  responsive = false,
}: {
  number: number;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  isBonus?: boolean;
  pulse?: boolean;
  responsive?: boolean;
}) => {
  const config = getBallColorConfig(number);

  const sizeClasses = responsive
    ? 'w-full max-w-[44px] aspect-square sm:w-11 sm:h-11 text-xs sm:text-base font-black shadow-md'
    : {
        sm: 'w-8 h-8 text-xs font-extrabold shadow-sm',
        md: 'w-10 h-10 text-sm font-black shadow-md',
        lg: 'w-12 h-12 text-base font-black shadow-lg',
        xl: 'w-14 h-14 text-xl font-black shadow-xl',
      }[size] || 'w-10 h-10 text-sm font-black';

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none group ${
        responsive ? 'w-full max-w-[44px] sm:w-auto' : ''
      }`}
    >
      <div
        className={`font-num rounded-full flex items-center justify-center border ${config.bg} ${config.text} ${config.border} ${sizeClasses} relative overflow-hidden transition-transform duration-200 transform group-hover:scale-110 ${
          pulse ? 'animate-pulse' : ''
        }`}
        style={{
          boxShadow:
            'inset -2px -3px 6px rgba(0,0,0,0.18), inset 2px 2px 5px rgba(255,255,255,0.65), 0 4px 10px rgba(15,23,42,0.12)',
        }}
      >
        {/* 볼 표면 광택 효과 */}
        <div className="absolute top-1 left-1.5 w-1/3 h-1/4 bg-white/55 rounded-full blur-[0.6px] pointer-events-none" />
        <span className="relative z-10 tracking-tight">{number}</span>
      </div>
      {isBonus && (
        <span className="absolute -top-1.5 -right-1.5 bg-amber-400 text-amber-950 text-[9px] font-black px-1.5 py-0.5 rounded-full shadow-sm border border-white">
          +B
        </span>
      )}
    </div>
  );
};

// 원형 점수 게이지 SVG 컴포넌트 (한눈에 점수 파악)
const ScoreDonutGauge = ({ score, strokeColor }: { score: number; strokeColor: string }) => {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.max(0, Math.min(100, score)) / 100) * circumference;

  return (
    <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="#F1F5F9"
          strokeWidth="10"
        />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-num text-3xl font-black text-slate-900 leading-none">{score}</span>
        <span className="text-[11px] font-bold text-slate-400 mt-0.5">/ 100점</span>
      </div>
    </div>
  );
};

// 선택된 6개 번호에 대한 통계 적합도 계산
const calculateLottoAnalysis = (numbers: number[]) => {
  if (!numbers || numbers.length !== 6) return null;
  const sorted = [...numbers].sort((a, b) => a - b);

  // 1. 총합(Sum) 계산
  const sum = sorted.reduce((acc, curr) => acc + curr, 0);
  let sumScore = 0;
  let sumStatus = '보통';
  let sumBadgeColor = 'bg-amber-100 text-amber-800';
  if (sum >= 120 && sum <= 160) {
    sumScore = 30;
    sumStatus = '황금구간 딱 맞아요! ✨';
    sumBadgeColor = 'bg-emerald-100 text-emerald-700';
  } else if ((sum >= 100 && sum < 120) || (sum > 160 && sum <= 180)) {
    sumScore = 20;
    sumStatus = '적정 구간이에요 😊';
    sumBadgeColor = 'bg-sky-100 text-sky-700';
  } else {
    sumScore = 8;
    sumStatus = '살짝 극단적이에요 😅';
    sumBadgeColor = 'bg-rose-100 text-rose-700';
  }

  // 2. 홀짝 비율 (Odd:Even)
  const oddCount = sorted.filter((n) => n % 2 !== 0).length;
  const evenCount = 6 - oddCount;
  let oddEvenScore = 0;
  let oddEvenText = `${oddCount}:${evenCount}`;
  let oddEvenComment = '조금 쏠렸어요 😅';
  if (oddCount === 3 && evenCount === 3) {
    oddEvenScore = 25;
    oddEvenComment = '완벽한 반반 밸런스! 👍';
  } else if ((oddCount === 2 && evenCount === 4) || (oddCount === 4 && evenCount === 2)) {
    oddEvenScore = 22;
    oddEvenComment = '가장 잘 나오는 황금 비율! 😊';
  } else if ((oddCount === 1 && evenCount === 5) || (oddCount === 5 && evenCount === 1)) {
    oddEvenScore = 10;
    oddEvenComment = '한쪽으로 살짝 쏠렸어요';
  } else {
    oddEvenScore = 2;
    oddEvenComment = '올 홀/짝은 매우 희귀해요!';
  }

  // 3. 고저 비율 (Low:High / 저: 1~22, 고: 23~45)
  const lowCount = sorted.filter((n) => n <= 22).length;
  const highCount = 6 - lowCount;
  let lowHighScore = 0;
  let lowHighComment = '한쪽에 몰려 있어요';
  if (lowCount === 3 && highCount === 3) {
    lowHighScore = 20;
    lowHighComment = '앞뒤 균형이 완벽해요! 👍';
  } else if ((lowCount === 2 && highCount === 4) || (lowCount === 4 && highCount === 2)) {
    lowHighScore = 17;
    lowHighComment = '아주 안정적인 분포예요 😊';
  } else if ((lowCount === 1 && highCount === 5) || (lowCount === 5 && highCount === 1)) {
    lowHighScore = 8;
    lowHighComment = '고저 편차가 조금 있어요';
  } else {
    lowHighScore = 3;
    lowHighComment = '한쪽 영역에만 몰렸어요 😅';
  }

  // 4. 연속 번호(연번) 판별 (예: 14, 15)
  let consecutivePairs = 0;
  const consecutiveSets: string[] = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    if (sorted[i + 1] - sorted[i] === 1) {
      consecutivePairs++;
      consecutiveSets.push(`${sorted[i]}-${sorted[i + 1]}`);
    }
  }
  let consecutiveScore = 0;
  if (consecutivePairs === 1) {
    consecutiveScore = 15;
  } else if (consecutivePairs === 0) {
    consecutiveScore = 13;
  } else if (consecutivePairs === 2) {
    consecutiveScore = 8;
  } else {
    consecutiveScore = 3;
  }

  // 5. 끝수(끝자리) 다양성 분석
  const lastDigits = sorted.map((n) => n % 10);
  const uniqueLastDigits = new Set(lastDigits).size;
  let lastDigitScore = 0;
  if (uniqueLastDigits >= 5) {
    lastDigitScore = 10;
  } else if (uniqueLastDigits === 4) {
    lastDigitScore = 7;
  } else {
    lastDigitScore = 3;
  }

  // 총점 계산 (100점 만점)
  const totalScore = Math.min(
    100,
    sumScore + oddEvenScore + lowHighScore + consecutiveScore + lastDigitScore
  );

  let grade = 'D';
  let gradeEmoji = '🎲';
  let gradeColor = 'text-rose-700 border-rose-200 bg-rose-50';
  let ringColor = '#F43F5E';
  let gradeDesc = '개성 만점 희귀 조합이에요! 반전을 노려볼까요?';

  if (totalScore >= 90) {
    grade = 'S';
    gradeEmoji = '👑';
    gradeColor = 'text-emerald-700 border-emerald-200 bg-emerald-50';
    ringColor = '#10B981';
    gradeDesc = '역대 당첨 황금 통계에 찰떡같이 들어맞는 슈퍼 밸런스예요!';
  } else if (totalScore >= 80) {
    grade = 'A';
    gradeEmoji = '🌟';
    gradeColor = 'text-sky-700 border-sky-200 bg-sky-50';
    ringColor = '#0EA5E9';
    gradeDesc = '균형이 아주 탄탄하고 보기 좋은 안정적 조합이에요!';
  } else if (totalScore >= 70) {
    grade = 'B';
    gradeEmoji = '😊';
    gradeColor = 'text-amber-800 border-amber-200 bg-amber-50';
    ringColor = '#F59E0B';
    gradeDesc = '무난하고 기분 좋게 도전해 볼 만한 조합이에요!';
  } else if (totalScore >= 60) {
    grade = 'C';
    gradeEmoji = '🤔';
    gradeColor = 'text-orange-700 border-orange-200 bg-orange-50';
    ringColor = '#F97316';
    gradeDesc = '홀짝이나 총합이 한쪽으로 조금 치우친 조합이에요.';
  }

  // 번호대별 분포 (9개씩 5구간 균등 분할)
  const sections = [
    { label: '1~9', count: sorted.filter((n) => n <= 9).length, color: 'bg-amber-400', soft: 'bg-amber-50 text-amber-800' },
    { label: '10~18', count: sorted.filter((n) => n > 9 && n <= 18).length, color: 'bg-sky-500', soft: 'bg-sky-50 text-sky-800' },
    { label: '19~27', count: sorted.filter((n) => n > 18 && n <= 27).length, color: 'bg-rose-500', soft: 'bg-rose-50 text-rose-800' },
    { label: '28~36', count: sorted.filter((n) => n > 27 && n <= 36).length, color: 'bg-slate-500', soft: 'bg-slate-100 text-slate-700' },
    { label: '37~45', count: sorted.filter((n) => n > 36).length, color: 'bg-emerald-500', soft: 'bg-emerald-50 text-emerald-800' },
  ];

  return {
    sorted,
    sum,
    sumStatus,
    sumBadgeColor,
    sumScore,
    oddCount,
    evenCount,
    oddEvenText,
    oddEvenScore,
    oddEvenComment,
    lowCount,
    highCount,
    lowHighScore,
    lowHighComment,
    consecutivePairs,
    consecutiveSets,
    consecutiveScore,
    uniqueLastDigits,
    lastDigitScore,
    totalScore,
    grade,
    gradeEmoji,
    gradeColor,
    ringColor,
    gradeDesc,
    sections,
  };
};

// 역대 회차 시뮬레이션 매칭
const matchAgainstHistory = (selectedNumbers: number[], historyList: LottoHistoryItem[]) => {
  if (!selectedNumbers || selectedNumbers.length !== 6) return null;
  const userSet = new Set(selectedNumbers);

  const matchResults = {
    firstRank: [] as number[],
    secondRank: [] as number[],
    thirdRank: [] as number[],
    fourthRank: [] as number[],
    fifthRank: [] as number[],
    totalMatchedRounds: 0,
    bestRank: '새로운 미출현 조합 ✨',
    detailList: [] as { round: number; date: string; matchCount: number; bonusMatched: boolean; rank: number }[],
  };

  historyList.forEach((hist) => {
    let matchCount = 0;
    hist.numbers.forEach((num) => {
      if (userSet.has(num)) matchCount++;
    });

    const bonusMatched = userSet.has(hist.bonus);
    let rank: number | null = null;

    if (matchCount === 6) {
      rank = 1;
      matchResults.firstRank.push(hist.round);
    } else if (matchCount === 5 && bonusMatched) {
      rank = 2;
      matchResults.secondRank.push(hist.round);
    } else if (matchCount === 5) {
      rank = 3;
      matchResults.thirdRank.push(hist.round);
    } else if (matchCount === 4) {
      rank = 4;
      matchResults.fourthRank.push(hist.round);
    } else if (matchCount === 3) {
      rank = 5;
      matchResults.fifthRank.push(hist.round);
    }

    if (rank) {
      matchResults.totalMatchedRounds++;
      matchResults.detailList.push({
        round: hist.round,
        date: hist.date,
        matchCount,
        bonusMatched,
        rank,
      });
    }
  });

  if (matchResults.firstRank.length > 0) matchResults.bestRank = '🥇 1등 당첨 이력!';
  else if (matchResults.secondRank.length > 0) matchResults.bestRank = '🥈 2등 당첨 이력!';
  else if (matchResults.thirdRank.length > 0) matchResults.bestRank = '🥉 3등 당첨 이력';
  else if (matchResults.fourthRank.length > 0) matchResults.bestRank = '🎉 4등 당첨 이력';
  else if (matchResults.fifthRank.length > 0) matchResults.bestRank = '🍀 5등 당첨 이력';

  return matchResults;
};

// 전략별 로또 번호 1게임 생성기
const generateLottoSet = (algorithmType: string, customHistory: LottoHistoryItem[] = LOTTO_HISTORY_DATA) => {
  const recentCounts: Record<number, number> = {};
  for (let i = 1; i <= 45; i++) recentCounts[i] = 0;

  const recentRounds = customHistory.slice(0, 15);
  recentRounds.forEach((r) => {
    r.numbers.forEach((n) => recentCounts[n]++);
  });

  const allBalls = Array.from({ length: 45 }, (_, i) => i + 1);

  if (algorithmType === 'balanced') {
    let attempts = 0;
    while (attempts < 500) {
      attempts++;
      const shuffled = [...allBalls].sort(() => Math.random() - 0.5);
      const pick = shuffled.slice(0, 6).sort((a, b) => a - b);
      const sum = pick.reduce((a, b) => a + b, 0);
      const odds = pick.filter((n) => n % 2 !== 0).length;

      let conPairs = 0;
      for (let i = 0; i < 5; i++) {
        if (pick[i + 1] - pick[i] === 1) conPairs++;
      }

      if (sum >= 120 && sum <= 165 && (odds === 3 || odds === 2 || odds === 4) && conPairs <= 1) {
        return pick;
      }
    }
  } else if (algorithmType === 'hot') {
    const cumulativeStats = buildBallStatsFromHistory(customHistory);
    const weights = allBalls.map((n) => {
      const base = cumulativeStats[n] || 160;
      const recentBoost = (recentCounts[n] || 0) * 15;
      return { num: n, weight: base + recentBoost };
    });

    const picked = new Set<number>();
    while (picked.size < 6) {
      const totalWeight = weights.filter((w) => !picked.has(w.num)).reduce((acc, w) => acc + w.weight, 0);
      let randomVal = Math.random() * totalWeight;
      for (const item of weights) {
        if (!picked.has(item.num)) {
          if (randomVal <= item.weight) {
            picked.add(item.num);
            break;
          }
          randomVal -= item.weight;
        }
      }
    }
    return Array.from(picked).sort((a, b) => a - b);
  } else if (algorithmType === 'cold') {
    const cumulativeStats = buildBallStatsFromHistory(customHistory);
    const maxCumulative = Math.max(...Object.values(cumulativeStats), 200);
    const weights = allBalls.map((n) => {
      const baseReverse = maxCumulative + 30 - (cumulativeStats[n] || 160);
      const recentReverse = 6 - (recentCounts[n] || 0);
      return { num: n, weight: Math.max(10, baseReverse + recentReverse * 20) };
    });

    const picked = new Set<number>();
    while (picked.size < 6) {
      const totalWeight = weights.filter((w) => !picked.has(w.num)).reduce((acc, w) => acc + w.weight, 0);
      let randomVal = Math.random() * totalWeight;
      for (const item of weights) {
        if (!picked.has(item.num)) {
          if (randomVal <= item.weight) {
            picked.add(item.num);
            break;
          }
          randomVal -= item.weight;
        }
      }
    }
    return Array.from(picked).sort((a, b) => a - b);
  } else {
    const sortedByRecent = [...allBalls].sort((a, b) => recentCounts[b] - recentCounts[a]);
    const hotPool = sortedByRecent.slice(0, 18);
    const coldPool = sortedByRecent.slice(27, 45);

    let attempts = 0;
    while (attempts < 200) {
      attempts++;
      const pick = new Set<number>();

      const shuffledHot = [...hotPool].sort(() => Math.random() - 0.5);
      shuffledHot.slice(0, 3).forEach((n) => pick.add(n));

      const shuffledCold = [...coldPool].sort(() => Math.random() - 0.5);
      shuffledCold.slice(0, 2).forEach((n) => pick.add(n));

      while (pick.size < 6) {
        const r = allBalls[Math.floor(Math.random() * allBalls.length)];
        pick.add(r);
      }

      const res = Array.from(pick).sort((a, b) => a - b);
      const sum = res.reduce((a, b) => a + b, 0);
      if (sum >= 110 && sum <= 175) {
        return res;
      }
    }
  }

  return [...allBalls].sort(() => Math.random() - 0.5).slice(0, 6).sort((a, b) => a - b);
};

export default function App() {
  // 탭 제어: 'manual' (내 번호 분석), 'recommend' (AI 번호 뽑기), 'history' (역대 당첨번호), 'stats' (1~45 통계)
  const [activeTab, setActiveTab] = useState('manual');

  // 동행복권 전체 회차(1~1253회) 기본 데이터와 로컬 스토리지 신규 동기화 캐시를 병합 로드
  const [historyData, setHistoryData] = useState<LottoHistoryItem[]>(() => {
    const roundMap = new Map<number, LottoHistoryItem>();
    LOTTO_HISTORY_DATA.forEach((item) => roundMap.set(item.round, item));

    try {
      const cached = localStorage.getItem('lotto_history_cache');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) {
          parsed.forEach((item: LottoHistoryItem) => {
            // 기본 JSON(1~1253회)에 없는 신규 회차(1254회~)만 추가 반영
            if (item && typeof item.round === 'number' && !roundMap.has(item.round)) {
              roundMap.set(item.round, item);
            }
          });
        }
      }
    } catch (e) {
      console.error('캐시 로드 실패:', e);
    }

    return Array.from(roundMap.values()).sort((a, b) => b.round - a.round);
  });

  const [isSyncing, setIsSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState({ current: 0, total: 0 });
  const [syncStatus, setSyncStatus] = useState('');

  // 내 번호 분석기 상태
  const [selectedNumbers, setSelectedNumbers] = useState<number[]>([7, 12, 19, 28, 34, 41]);
  const [copiedToast, setCopiedToast] = useState('');

  // AI 추천기 상태
  const [recommendAlgorithm, setRecommendAlgorithm] = useState('balanced');
  const [gameCount, setGameCount] = useState(5);
  const [generatedGames, setGeneratedGames] = useState<number[][]>([]);
  const [isGenerating, setIsGenerating] = useState(false);

  // 히스토리 필터 상태 (다중 번호 AND 조건 및 보너스 번호 포함 토글)
  const [searchRound, setSearchRound] = useState('');
  const [filterBalls, setFilterBalls] = useState<number[]>([]);
  const [includeBonusInFilter, setIncludeBonusInFilter] = useState(true);
  const [visibleHistoryCount, setVisibleHistoryCount] = useState(50);

  // 필터/검색 조건이 바뀌면 표시 개수를 50개로 리셋해 스크롤·렌더링 성능 유지
  useEffect(() => {
    setVisibleHistoryCount(50);
  }, [searchRound, filterBalls, includeBonusInFilter]);

  // 히스토리 번호 필터 다중 선택 토글
  const toggleFilterBall = (num: number) => {
    setFilterBalls((prev) =>
      prev.includes(num)
        ? prev.filter((n) => n !== num)
        : [...prev, num].sort((a, b) => a - b)
    );
  };

  // 히스토리 필터 초기화
  const resetHistoryFilters = () => {
    setSearchRound('');
    setFilterBalls([]);
    setIncludeBonusInFilter(true);
  };

  // 통계 탭 정렬 기준 상태 ('num' | 'desc' | 'asc')
  const [statsSortBy, setStatsSortBy] = useState<'num' | 'desc' | 'asc'>('num');

  // QR 공유 모달 및 QR 스캔 인터랙션 상태
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrModalMode, setQrModalMode] = useState<QrMode>('lucky');
  const [qrTicketNumbers, setQrTicketNumbers] = useState<number[]>([7, 12, 19, 28, 34, 41]);
  const [chatAutoOpenTrigger, setChatAutoOpenTrigger] = useState(0);
  const [receivedTicketBanner, setReceivedTicketBanner] = useState<number[] | null>(null);
  const [luckyDrawModal, setLuckyDrawModal] = useState<{
    isOpen: boolean;
    isSpinning: boolean;
    numbers: number[];
  }>({
    isOpen: false,
    isSpinning: false,
    numbers: [],
  });

  // 복사/적용 안내 토스트 타이머
  const showToast = (msg: string) => {
    setCopiedToast(msg);
    setTimeout(() => setCopiedToast(''), 2600);
  };

  // QR 공유 모달 열기 헬퍼
  const openQrModal = (mode: QrMode, numbers?: number[]) => {
    setQrModalMode(mode);
    const targetNums =
      numbers && numbers.length === 6
        ? numbers
        : selectedNumbers.length === 6
        ? selectedNumbers
        : [7, 12, 19, 28, 34, 41];
    setQrTicketNumbers([...targetNums].sort((a, b) => a - b));
    setQrModalOpen(true);
  };

  // QR 스캔(?action=lucky) 시 실행되는 즉석 행운 추첨 연출 함수
  const startLuckyDrawExperience = () => {
    const pickRandom6 = () => {
      const pool = Array.from({ length: 45 }, (_, i) => i + 1);
      return pool
        .sort(() => Math.random() - 0.5)
        .slice(0, 6)
        .sort((a, b) => a - b);
    };

    setLuckyDrawModal({
      isOpen: true,
      isSpinning: true,
      numbers: pickRandom6(),
    });

    const spinTimer = window.setInterval(() => {
      setLuckyDrawModal((prev) =>
        prev.isOpen ? { ...prev, numbers: pickRandom6() } : prev
      );
    }, 90);

    window.setTimeout(() => {
      window.clearInterval(spinTimer);
      // 다채로운 등급 결과를 위해 밸런스/랜덤 조합을 자연스럽게 혼합 추첨
      const finalNumbers =
        Math.random() < 0.55
          ? generateLottoSet('balanced', historyData)
          : pickRandom6();
      setLuckyDrawModal({
        isOpen: true,
        isSpinning: false,
        numbers: finalNumbers,
      });
    }, 1550);
  };

  // QR 모달 내 "스캔 화면 미리보기" 액션 핸들러
  const handlePreviewQrAction = (mode: QrMode, numbers: number[]) => {
    if (mode === 'lucky') {
      startLuckyDrawExperience();
    } else if (mode === 'chat') {
      setChatAutoOpenTrigger((c) => c + 1);
    } else {
      const sorted = [...numbers].sort((a, b) => a - b);
      setSelectedNumbers(sorted);
      setActiveTab('manual');
      setReceivedTicketBanner(sorted);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast('🎟️ QR 티켓으로 공유받은 행운 번호가 도착했어요!');
    }
  };

  // URL 쿼리 파라미터(?action=lucky, ?action=chat, ?nums=...) 감지 및 액션 자동 실행
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const action = params.get('action');
    const numsRaw = params.get('nums');

    if (action === 'lucky') {
      startLuckyDrawExperience();
      window.history.replaceState({}, '', window.location.pathname);
    } else if (action === 'chat') {
      setChatAutoOpenTrigger((c) => c + 1);
      window.history.replaceState({}, '', window.location.pathname);
    } else if (numsRaw) {
      const parsed = Array.from(
        new Set(
          numsRaw
            .split(',')
            .map((v) => parseInt(v.trim(), 10))
            .filter((n) => !isNaN(n) && n >= 1 && n <= 45)
        )
      ).sort((a, b) => a - b);

      if (parsed.length === 6) {
        setSelectedNumbers(parsed);
        setActiveTab('manual');
        setReceivedTicketBanner(parsed);
        showToast('🎟️ QR 티켓으로 공유받은 행운 번호 6개가 적용됐어요!');
      }
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  // 동행복권 최신 회차 데이터 자동 동기화 함수
  const syncLatestLottoData = async (currentList: LottoHistoryItem[], force = false) => {
    const calculatedTarget = calculateLatestRound();
    const currentMax =
      currentList.length > 0 ? Math.max(...currentList.map((item) => item.round)) : 1253;

    if (calculatedTarget <= currentMax && !force) {
      setSyncStatus(`최신 ${currentMax}회차까지 연동 완료`);
      return;
    }

    setIsSyncing(true);
    setSyncStatus(`최신 회차(${currentMax + 1}~${calculatedTarget}회) 불러오는 중...`);

    const missingRounds: number[] = [];
    for (let r = currentMax + 1; r <= calculatedTarget; r++) {
      missingRounds.push(r);
    }

    const targetRounds =
      missingRounds.length > 100 ? missingRounds.slice(missingRounds.length - 100) : missingRounds;

    setSyncProgress({ current: 0, total: targetRounds.length });

    const newFetched: LottoHistoryItem[] = [];
    const BATCH_SIZE = 8;

    for (let i = 0; i < targetRounds.length; i += BATCH_SIZE) {
      const chunk = targetRounds.slice(i, i + BATCH_SIZE);
      const results = await Promise.all(chunk.map((r) => fetchLottoRoundData(r)));
      results.forEach((res) => {
        if (res) newFetched.push(res);
      });
      setSyncProgress({
        current: Math.min(i + BATCH_SIZE, targetRounds.length),
        total: targetRounds.length,
      });
    }

    if (newFetched.length > 0) {
      setHistoryData((prev) => {
        const roundMap = new Map<number, LottoHistoryItem>();
        prev.forEach((item) => roundMap.set(item.round, item));
        newFetched.forEach((item) => roundMap.set(item.round, item));
        const merged = Array.from(roundMap.values()).sort((a, b) => b.round - a.round);
        try {
          // 기본 JSON(1~1253회) 이후 새로 동기화된 회차만 경량 캐시로 저장
          const extraRounds = merged.filter((item) => item.round > 1253);
          localStorage.setItem('lotto_history_cache', JSON.stringify(extraRounds));
        } catch (e) {
          console.error('캐시 저장 실패:', e);
        }
        return merged;
      });

      const maxUpdated = Math.max(...newFetched.map((f) => f.round));
      setSyncStatus(`최신 ${maxUpdated}회차 반영 완료!`);
      showToast(`🎉 동행복권 최신 ${maxUpdated}회차 데이터가 반영되었어요!`);
    } else {
      setSyncStatus(`최신 ${currentMax}회차 연동 완료`);
    }

    setIsSyncing(false);
  };

  // 앱이 켜질 때 최신 회차 번호들을 자동으로 가져와 업데이트
  useEffect(() => {
    syncLatestLottoData(historyData);
  }, []);

  // 번호 토글 (내 분석기)
  const toggleNumber = (num: number) => {
    if (selectedNumbers.includes(num)) {
      setSelectedNumbers(selectedNumbers.filter((n) => n !== num));
    } else {
      if (selectedNumbers.length >= 6) {
        showToast('💡 로또 번호는 최대 6개까지만 고를 수 있어요!');
        return;
      }
      setSelectedNumbers([...selectedNumbers, num].sort((a, b) => a - b));
    }
  };

  // 반자동 채우기
  const autoFillRemaining = () => {
    const needed = 6 - selectedNumbers.length;
    if (needed <= 0) return;
    const available = Array.from({ length: 45 }, (_, i) => i + 1).filter(
      (n) => !selectedNumbers.includes(n)
    );
    const randomPick = available.sort(() => Math.random() - 0.5).slice(0, needed);
    setSelectedNumbers([...selectedNumbers, ...randomPick].sort((a, b) => a - b));
  };

  // 완전 랜덤 6개 생성
  const randomizeAll = () => {
    const all = Array.from({ length: 45 }, (_, i) => i + 1);
    const randomPick = all
      .sort(() => Math.random() - 0.5)
      .slice(0, 6)
      .sort((a, b) => a - b);
    setSelectedNumbers(randomPick);
  };

  // 초기화
  const resetSelection = () => {
    setSelectedNumbers([]);
  };

  // 추천기 생성 트리거
  const handleGenerateRecommendation = () => {
    setIsGenerating(true);
    setTimeout(() => {
      const games: number[][] = [];
      for (let i = 0; i < gameCount; i++) {
        games.push(generateLottoSet(recommendAlgorithm, historyData));
      }
      setGeneratedGames(games);
      setIsGenerating(false);
    }, 350);
  };

  // 추천 세트 첫 로드 시 자동 생성 1회
  useEffect(() => {
    if (generatedGames.length === 0) {
      const initial: number[][] = [];
      for (let i = 0; i < 5; i++) {
        initial.push(generateLottoSet('balanced', historyData));
      }
      setGeneratedGames(initial);
    }
  }, [historyData]);

  // 분석 결과 실시간 산출
  const analysisReport = useMemo(() => calculateLottoAnalysis(selectedNumbers), [selectedNumbers]);

  // QR 공유 티켓 및 즉석 추첨 팝업 분석 결과
  const qrTicketAnalysis = useMemo(() => calculateLottoAnalysis(qrTicketNumbers), [qrTicketNumbers]);
  const luckyDrawAnalysis = useMemo(
    () =>
      !luckyDrawModal.isSpinning && luckyDrawModal.numbers.length === 6
        ? calculateLottoAnalysis(luckyDrawModal.numbers)
        : null,
    [luckyDrawModal]
  );

  // 역대 회차 매칭 결과 실시간 산출
  const historyMatchReport = useMemo(
    () => matchAgainstHistory(selectedNumbers, historyData),
    [selectedNumbers, historyData]
  );

  // 클립보드 복사
  const copyToClipboard = (numbers: number[], label = '번호') => {
    const text = numbers.join(', ');
    navigator.clipboard.writeText(text);
    showToast(`📋 [${label}] 복사 완료: ${text}`);
  };

  // 추천 번호를 내 분석기로 가져오기
  const loadIntoAnalyzer = (numbers: number[]) => {
    setSelectedNumbers([...numbers].sort((a, b) => a - b));
    setActiveTab('manual');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast('🎯 선택한 번호를 [내 번호 분석]에 쏙 넣었어요!');
  };

  // 챗봇 전달용 역대 당첨 번호 데이터 변환 (LottoDrawRecord 형식 매핑)
  const chatbotHistoryData = useMemo<LottoDrawRecord[]>(
    () =>
      historyData.map((item) => ({
        drwNo: item.round,
        drwNoDate: item.date,
        numbers: item.numbers,
        bonus: item.bonus,
      })),
    [historyData]
  );

  // 챗봇에서 '내 분석기에 바로 꽂기' 클릭 시 6개 번호 세팅 및 분석 탭 전환
  const handleApplyChatbotNumbers = (numbers: number[]) => {
    setSelectedNumbers([...numbers].sort((a, b) => a - b));
    setActiveTab('manual');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast('🍀 럭키봇 추천 번호가 [내 번호 분석]에 바로 적용됐어요!');
  };

  // 전체 회차(1회~최신회) 데이터를 기반으로 실시간 누적 출현 통계 계산
  const dynamicBallStats = useMemo(() => buildBallStatsFromHistory(historyData), [historyData]);

  // 통계 탭용 Top / Bottom 출현 번호 및 정렬 리스트 계산
  const {
    top5Balls,
    bottom5Balls,
    colorGroupStats,
    minStatCount,
    maxStatCount,
    avgStatCount,
    sortedAllStats,
  } = useMemo(() => {
      const entries = Object.entries(dynamicBallStats).map(([k, v]) => ({
        num: parseInt(k, 10),
        count: v,
      }));

      const sortedDesc = [...entries].sort((a, b) => b.count - a.count);
      const top5 = sortedDesc.slice(0, 5);
      const bottom5 = [...sortedDesc].reverse().slice(0, 5);
      const maxCount = sortedDesc[0]?.count || 200;
      const minCount = sortedDesc[sortedDesc.length - 1]?.count || 140;

      const groupSums = {
        yellow: 0,
        blue: 0,
        red: 0,
        gray: 0,
        green: 0,
        total: 0,
      };

      entries.forEach((e) => {
        groupSums.total += e.count;
        if (e.num <= 9) groupSums.yellow += e.count;
        else if (e.num <= 18) groupSums.blue += e.count;
        else if (e.num <= 27) groupSums.red += e.count;
        else if (e.num <= 36) groupSums.gray += e.count;
        else groupSums.green += e.count;
      });

      const sortedList = [...entries].sort((a, b) => {
        if (statsSortBy === 'desc') return b.count - a.count || a.num - b.num;
        if (statsSortBy === 'asc') return a.count - b.count || a.num - b.num;
        return a.num - b.num;
      });

      return {
        top5Balls: top5,
        bottom5Balls: bottom5,
        colorGroupStats: groupSums,
        minStatCount: minCount,
        maxStatCount: maxCount,
        avgStatCount: Math.round(groupSums.total / 45),
        sortedAllStats: sortedList,
      };
    }, [dynamicBallStats, statsSortBy]);

  // 필터링된 히스토리 (회차 정확 일치/범위 검색 + 다중 번호 AND 조건)
  const filteredHistory = useMemo(() => {
    const trimmed = searchRound.trim();
    const rangeMatch = trimmed.match(/^(\d+)\s*[~-]\s*(\d+)$/);
    const exactDigits = trimmed.replace(/[^0-9]/g, '');

    return historyData.filter((item) => {
      if (trimmed) {
        if (rangeMatch) {
          const minR = Math.min(Number(rangeMatch[1]), Number(rangeMatch[2]));
          const maxR = Math.max(Number(rangeMatch[1]), Number(rangeMatch[2]));
          if (item.round < minR || item.round > maxR) return false;
        } else if (exactDigits) {
          // 입력한 회차 번호와 정확히 일치하는 회차만 표시 (예: '1' 입력 시 1회차만)
          if (item.round !== Number(exactDigits)) return false;
        } else {
          return false;
        }
      }
      if (filterBalls.length > 0) {
        const targetPool = includeBonusInFilter
          ? [...item.numbers, item.bonus]
          : item.numbers;
        const allMatched = filterBalls.every((num) => targetPool.includes(num));
        if (!allMatched) return false;
      }
      return true;
    });
  }, [historyData, searchRound, filterBalls, includeBonusInFilter]);

  // 총합 황금구간 슬라이더 위치 계산 (최소 21 ~ 최대 255)
  const sumMarkerPercent = analysisReport
    ? Math.max(2, Math.min(98, ((analysisReport.sum - 21) / (255 - 21)) * 100))
    : 50;
  const goldenStartPercent = ((120 - 21) / (255 - 21)) * 100;
  const goldenWidthPercent = ((160 - 120) / (255 - 21)) * 100;

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FFFDF7] via-[#F7FAFF] to-[#FFF6ED] text-slate-800 flex flex-col relative overflow-x-hidden">
      {/* 은은한 파스텔 배경 장식 */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden -z-10">
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-amber-200/30 blur-3xl" />
        <div className="absolute top-1/3 -right-24 w-80 h-80 rounded-full bg-sky-200/30 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 w-96 h-96 rounded-full bg-rose-200/25 blur-3xl" />
      </div>

      {/* 상단 토스트 알림 */}
      {copiedToast && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-slate-900/95 text-white px-5 py-2.5 rounded-full shadow-xl text-sm font-bold flex items-center gap-2 border border-white/10">
          <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{copiedToast}</span>
        </div>
      )}

      {/* 밝고 깔끔한 메인 네비게이션 헤더 (초소형 커버 화면 340px~데스크톱 완벽 대응) */}
      <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-amber-100/90 shadow-[0_4px_20px_rgba(245,158,11,0.06)]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 sm:py-3 flex flex-col md:flex-row md:items-center justify-between gap-2.5 sm:gap-3">
          {/* 브랜드 로고 & 최신 회차 연동 칩 */}
          <div className="flex items-center justify-between md:justify-start gap-2 sm:gap-3 min-w-0">
            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 shrink-0">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-gradient-to-br from-amber-300 via-orange-400 to-rose-400 flex items-center justify-center shadow-md shadow-orange-200 shrink-0">
                <Clover className="w-4 h-4 sm:w-5 sm:h-5 text-white drop-shadow-sm" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <h1 className="text-[clamp(0.95rem,4.2vw,1.25rem)] font-black tracking-tight text-slate-900 whitespace-nowrap break-keep leading-tight">
                    럭키 로또 <span className="font-num text-orange-500">6/45</span>
                  </h1>
                  <span className="max-[400px]:hidden text-[10px] font-extrabold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full whitespace-nowrap break-keep shrink-0">
                    AI 놀이터
                  </span>
                </div>
                <p className="text-xs text-slate-500 font-medium hidden sm:block whitespace-nowrap">
                  한눈에 보는 즐거운 로또 통계 & 번호 분석기
                </p>
              </div>
            </div>

            {/* 동행복권 최신 회차 연동 상태 배지 & QR 공유 버튼 */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <div className="flex items-center gap-1 sm:gap-1.5 bg-emerald-50 border border-emerald-200/80 rounded-full px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs whitespace-nowrap break-keep shrink-0">
                {isSyncing ? (
                  <div className="flex items-center gap-1 text-amber-700 font-bold whitespace-nowrap">
                    <Loader2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-500 animate-spin shrink-0" />
                    <span>동기화 ({syncProgress.current}/{syncProgress.total})</span>
                  </div>
                ) : (
                  <>
                    <span className="relative flex h-2 w-2 shrink-0">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                    </span>
                    <span className="text-emerald-800 font-bold whitespace-nowrap break-keep" title={syncStatus}>
                      최신 <span className="font-num">{historyData[0]?.round || 1253}</span>회
                    </span>
                    <button
                      onClick={() => syncLatestLottoData(historyData, true)}
                      disabled={isSyncing}
                      title="최신 회차 새로고침"
                      className="p-0.5 hover:bg-emerald-100 rounded-full text-emerald-600 transition shrink-0"
                    >
                      <RotateCcw className="w-3 h-3" />
                    </button>
                  </>
                )}
              </div>

              <button
                onClick={() => openQrModal('lucky')}
                className="flex items-center gap-1 sm:gap-1.5 rounded-full bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 px-2.5 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-black text-white shadow-sm shadow-orange-200 transition hover:brightness-105 active:scale-95 whitespace-nowrap break-keep shrink-0"
                title="QR 코드 공유 및 모바일 연결"
              >
                <QrCode className="w-3.5 h-3.5 shrink-0" />
                <span>QR 공유</span>
              </button>
            </div>
          </div>

          {/* 4개 컬러풀 필(pill) 탭 네비게이션 */}
          <nav className="grid grid-cols-4 md:flex items-center gap-1 sm:gap-1.5 bg-slate-100/80 p-1 sm:p-1.5 rounded-2xl border border-slate-200/60">
            <button
              onClick={() => setActiveTab('manual')}
              className={`flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-3 py-2 rounded-xl text-[11px] sm:text-sm font-extrabold transition-all whitespace-nowrap break-keep ${
                activeTab === 'manual'
                  ? 'bg-gradient-to-r from-amber-400 to-orange-400 text-white shadow-md shadow-orange-200'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
              }`}
            >
              <Sliders className="max-[420px]:hidden w-3.5 h-3.5 shrink-0" />
              <span>내 번호 분석</span>
            </button>
            <button
              onClick={() => setActiveTab('recommend')}
              className={`flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-3 py-2 rounded-xl text-[11px] sm:text-sm font-extrabold transition-all whitespace-nowrap break-keep ${
                activeTab === 'recommend'
                  ? 'bg-gradient-to-r from-sky-400 to-blue-500 text-white shadow-md shadow-sky-200'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
              }`}
            >
              <Sparkles className="max-[420px]:hidden w-3.5 h-3.5 shrink-0" />
              <span>AI 뽑기</span>
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-3 py-2 rounded-xl text-[11px] sm:text-sm font-extrabold transition-all whitespace-nowrap break-keep ${
                activeTab === 'history'
                  ? 'bg-gradient-to-r from-emerald-400 to-teal-500 text-white shadow-md shadow-emerald-200'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
              }`}
            >
              <History className="max-[420px]:hidden w-3.5 h-3.5 shrink-0" />
              <span>역대 회차</span>
            </button>
            <button
              onClick={() => setActiveTab('stats')}
              className={`flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-3 py-2 rounded-xl text-[11px] sm:text-sm font-extrabold transition-all whitespace-nowrap break-keep ${
                activeTab === 'stats'
                  ? 'bg-gradient-to-r from-violet-500 to-pink-500 text-white shadow-md shadow-pink-200'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
              }`}
            >
              <BarChart3 className="max-[420px]:hidden w-3.5 h-3.5 shrink-0" />
              <span>1~45 통계</span>
            </button>
          </nav>
        </div>
      </header>

      {/* 가벼운 안내 한 줄 배너 */}
      <div className="max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 pt-3.5 sm:pt-4">
        <div className="flex items-center justify-between gap-2 bg-amber-50/90 border border-amber-200/70 rounded-2xl px-3.5 sm:px-4 py-2 text-xs text-amber-900 break-keep">
          <div className="flex items-center gap-2">
            <span className="text-sm shrink-0">💡</span>
            <span className="font-medium leading-relaxed">
              로또는 매 회차 독립시행! 통계 점수와 AI 추천은 <strong>재미있는 참고 지표</strong>로 가볍게 즐겨보세요.
            </span>
          </div>
          <span className="hidden md:inline-block shrink-0 font-bold text-amber-700 bg-white/80 px-2.5 py-0.5 rounded-full border border-amber-200/60 whitespace-nowrap">
            🍀 건전한 행운 습관
          </span>
        </div>
      </div>

      {/* 메인 콘텐츠 영역 (하단 플로팅 챗봇과 겹치지 않도록 하단 여백 pb-24 확보) */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-24">
        {/* ========================================================
            TAB 1: 내 번호 분석기 (마킹 & 한눈에 보는 시각화 리포트)
           ======================================================== */}
        {activeTab === 'manual' && (
          <div className="space-y-6">
            {/* QR 티켓으로 공유받아 접속했을 때 표시되는 축하 배너 */}
            {receivedTicketBanner && (
              <div className="bg-gradient-to-r from-sky-50 via-indigo-50 to-amber-50 border-2 border-sky-200 rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
                <div className="flex items-center gap-3">
                  <span className="w-11 h-11 rounded-2xl bg-white shadow-sm flex items-center justify-center text-2xl shrink-0">
                    🎟️
                  </span>
                  <div>
                    <div className="text-sm sm:text-base font-black text-slate-900">
                      QR 티켓으로 공유받은 행운 번호가 도착했어요!
                    </div>
                    <p className="text-xs text-slate-600 font-medium mt-0.5">
                      아래 마킹판에 6개 번호가 자동 세팅되었어요. 점수랑 역대 당첨 시뮬레이션을 확인해 보세요!
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setReceivedTicketBanner(null)}
                  className="self-end sm:self-center rounded-xl bg-white/90 hover:bg-white border border-sky-200 px-3 py-1.5 text-xs font-extrabold text-slate-600 transition"
                >
                  확인했어요 ✓
                </button>
              </div>
            )}

            {/* 상단 선택 번호 티켓 & 빠른 액션 바 */}
            <div className="bg-white border border-amber-100 rounded-3xl p-4 sm:p-6 shadow-[0_10px_30px_rgba(245,158,11,0.07)]">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-orange-600 bg-orange-50 px-3 py-1 rounded-full border border-orange-100 mb-1.5 whitespace-nowrap break-keep">
                    <span>🎯</span>
                    <span>내 행운 번호 진단</span>
                  </div>
                  <h2 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight break-keep">
                    번호 6개를 고르면 점수가 바로 나와요!
                  </h2>
                </div>

                {/* 빠른 제어 액션 버튼들 */}
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <button
                    onClick={autoFillRemaining}
                    disabled={selectedNumbers.length === 6}
                    className="flex items-center gap-1.5 px-3 sm:px-3.5 py-2 bg-sky-50 hover:bg-sky-100 disabled:opacity-40 text-sky-700 text-xs font-extrabold rounded-2xl border border-sky-200 transition active:scale-95 whitespace-nowrap break-keep"
                  >
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>반자동 채우기 ({6 - selectedNumbers.length})</span>
                  </button>
                  <button
                    onClick={randomizeAll}
                    className="flex items-center gap-1.5 px-3 sm:px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-extrabold rounded-2xl border border-amber-200 transition active:scale-95 whitespace-nowrap break-keep"
                  >
                    <Shuffle className="w-3.5 h-3.5 shrink-0" />
                    <span>완전 랜덤</span>
                  </button>
                  <button
                    onClick={resetSelection}
                    className="flex items-center gap-1.5 px-3 sm:px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-extrabold rounded-2xl border border-rose-200 transition active:scale-95 whitespace-nowrap break-keep"
                  >
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                    <span>비우기</span>
                  </button>
                  {selectedNumbers.length === 6 && (
                    <>
                      <button
                        onClick={() => copyToClipboard(selectedNumbers, '내 번호')}
                        className="flex items-center gap-1.5 px-3.5 sm:px-4 py-2 bg-gradient-to-r from-amber-400 to-orange-400 hover:brightness-105 text-white text-xs font-black rounded-2xl shadow-sm transition active:scale-95 whitespace-nowrap break-keep"
                      >
                        <Copy className="w-3.5 h-3.5 shrink-0" />
                        <span>번호 복사</span>
                      </button>
                      <button
                        onClick={() => openQrModal('ticket', selectedNumbers)}
                        className="flex items-center gap-1.5 px-3.5 sm:px-4 py-2 bg-gradient-to-r from-sky-500 to-indigo-500 hover:brightness-105 text-white text-xs font-black rounded-2xl shadow-sm transition active:scale-95 whitespace-nowrap break-keep"
                      >
                        <QrCode className="w-3.5 h-3.5 shrink-0" />
                        <span>QR 티켓</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* 현재 선택한 6개 볼 슬롯 (좁은 320px~375px 화면에서도 무조건 1줄 배치) */}
              <div className="mt-4 sm:mt-5 p-3 sm:p-4 rounded-2xl bg-gradient-to-r from-[#FFFDF5] via-[#FFF9EC] to-[#F5FAFF] border-2 border-dashed border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                <div className="w-full sm:w-auto flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                  <span className="text-xs font-extrabold text-slate-500 whitespace-nowrap break-keep self-start sm:self-center">
                    선택한 공 (<span className="font-num text-orange-500">{selectedNumbers.length}</span>/6)
                  </span>
                  <div className="grid grid-cols-6 gap-1.5 w-full sm:w-auto sm:flex sm:items-center sm:gap-2.5">
                    {selectedNumbers.map((n) => (
                      <button
                        key={n}
                        onClick={() => toggleNumber(n)}
                        className="w-full sm:w-auto flex items-center justify-center cursor-pointer focus:outline-none"
                        title="클릭하면 선택이 해제돼요"
                      >
                        <LottoBall number={n} size="lg" responsive />
                      </button>
                    ))}
                    {Array.from({ length: 6 - selectedNumbers.length }).map((_, idx) => (
                      <div
                        key={`empty-${idx}`}
                        className="w-full max-w-[44px] aspect-square mx-auto sm:w-11 sm:h-11 rounded-full border-2 border-dashed border-amber-300/80 bg-white/80 flex items-center justify-center text-xs sm:text-sm text-amber-400 font-black"
                      >
                        ?
                      </div>
                    ))}
                  </div>
                </div>

                {selectedNumbers.length < 6 ? (
                  <div className="w-full sm:w-auto justify-center text-xs font-bold text-orange-700 bg-orange-100/80 px-3 py-2 rounded-xl flex items-center gap-1.5 whitespace-nowrap break-keep">
                    <Info className="w-4 h-4 shrink-0" />
                    <span>{6 - selectedNumbers.length}개만 더 고르면 분석표가 열려요!</span>
                  </div>
                ) : (
                  <div className="w-full sm:w-auto justify-center text-xs font-bold text-emerald-700 bg-emerald-100/80 px-3 py-2 rounded-xl flex items-center gap-1.5 whitespace-nowrap break-keep">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>공을 누르면 쉽게 뺄 수 있어요</span>
                  </div>
                )}
              </div>
            </div>

            {/* 메인 2단 구성: [좌: 귀여운 로또 마킹 용지] & [우: 시각화 분석 대시보드] */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* 왼쪽: 밝은 로또 마킹 용지 (1~45) */}
              <div className="lg:col-span-5 bg-white border border-slate-200/80 rounded-3xl p-5 sm:p-6 shadow-[0_8px_28px_rgba(15,23,42,0.05)]">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                    <span className="w-7 h-7 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                      <Layers className="w-4 h-4" />
                    </span>
                    로또 마킹판 (1~45)
                  </h3>
                  <span className="text-xs font-semibold text-slate-400">톡톡 눌러서 선택!</span>
                </div>

                {/* 색상 범례 칩 (9개씩 5구간) */}
                <div className="flex flex-wrap items-center justify-between gap-1.5 mb-4 p-2.5 bg-slate-50 rounded-2xl border border-slate-100 text-[11px] font-bold">
                  <span className="flex items-center gap-1 text-amber-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                    1~9
                  </span>
                  <span className="flex items-center gap-1 text-sky-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
                    10~18
                  </span>
                  <span className="flex items-center gap-1 text-rose-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                    19~27
                  </span>
                  <span className="flex items-center gap-1 text-slate-600">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-500" />
                    28~36
                  </span>
                  <span className="flex items-center gap-1 text-emerald-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    37~45
                  </span>
                </div>

                {/* 7열 마킹 버튼 그리드 */}
                <div className="grid grid-cols-7 gap-2">
                  {Array.from({ length: 45 }, (_, i) => i + 1).map((num) => {
                    const isSelected = selectedNumbers.includes(num);
                    const config = getBallColorConfig(num);

                    return (
                      <button
                        key={num}
                        onClick={() => toggleNumber(num)}
                        className={`font-num h-11 sm:h-12 rounded-2xl text-sm font-black transition-all duration-150 relative flex items-center justify-center active:scale-90 ${
                          isSelected
                            ? `${config.bg} ${config.text} shadow-md scale-[0.97] ring-2 ring-offset-1 ring-orange-300`
                            : `bg-white text-slate-700 border border-slate-200/90 ${config.softBg} shadow-xs`
                        }`}
                      >
                        {!isSelected && (
                          <span
                            className={`absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full opacity-50 ${config.dot}`}
                          />
                        )}
                        {num}
                        {isSelected && (
                          <span className="absolute -top-1 -right-1 w-4 h-4 bg-white rounded-full flex items-center justify-center shadow border border-orange-200">
                            <Check className="w-2.5 h-2.5 text-orange-500 stroke-[3]" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* 귀여운 마킹 꿀팁 카드 */}
                <div className="mt-4 p-3.5 bg-sky-50/80 rounded-2xl border border-sky-100 text-xs text-sky-900 flex items-start gap-2.5">
                  <TrendingUp className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    <strong>꿀팁!</strong> 한 가지 색깔 번호대에 4개 이상 몰아 찍기보다, 여러 색깔에 골고루 나눠 고르면 통계 점수가 쑥 올라가요!
                  </p>
                </div>
              </div>

              {/* 오른쪽: 한눈에 들어오는 시각적 분석 리포트 */}
              <div className="lg:col-span-7 space-y-5">
                {analysisReport ? (
                  <>
                    {/* 1. 원형 게이지 종합 스코어 카드 */}
                    <div className="bg-white border border-slate-200/80 rounded-3xl p-5 sm:p-6 shadow-[0_8px_28px_rgba(15,23,42,0.05)] flex flex-col sm:flex-row items-center gap-5">
                      <ScoreDonutGauge
                        score={analysisReport.totalScore}
                        strokeColor={analysisReport.ringColor}
                      />

                      <div className="flex-1 text-center sm:text-left">
                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-black border ${analysisReport.gradeColor}`}
                          >
                            {analysisReport.gradeEmoji} {analysisReport.grade}등급 조합
                          </span>
                          <span className="text-xs font-bold text-slate-400">
                            역대 황금 통계 기준
                          </span>
                        </div>

                        <h3 className="text-lg sm:text-xl font-black text-slate-900 mt-2">
                          {analysisReport.gradeDesc}
                        </h3>

                        {/* 핵심 요약 3개 뱃지 */}
                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-3">
                          <span className="px-3 py-1 rounded-xl bg-amber-50 text-amber-800 border border-amber-200/70 text-xs font-extrabold">
                            총합 <span className="font-num">{analysisReport.sum}</span>
                          </span>
                          <span className="px-3 py-1 rounded-xl bg-sky-50 text-sky-800 border border-sky-200/70 text-xs font-extrabold">
                            홀짝 <span className="font-num">{analysisReport.oddEvenText}</span>
                          </span>
                          <span className="px-3 py-1 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200/70 text-xs font-extrabold">
                            고저 <span className="font-num">{analysisReport.lowCount}:{analysisReport.highCount}</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* 2. 번호 총합 황금구간 시각화 슬라이더 카드 */}
                    <div className="bg-white border border-slate-200/80 rounded-3xl p-5 shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2">
                          <span className="text-base">🎯</span>
                          <h4 className="text-sm font-black text-slate-900">
                            번호 총합 황금구간 위치
                          </h4>
                          <span className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full ${analysisReport.sumBadgeColor}`}>
                            {analysisReport.sumStatus}
                          </span>
                        </div>
                        <span className="font-num text-sm font-black text-amber-600">
                          {analysisReport.sumScore} / 30점
                        </span>
                      </div>

                      {/* 황금구간 시각화 트랙 */}
                      <div className="relative pt-7 pb-5">
                        {/* 현재 내 총합 말풍선 핀 */}
                        <div
                          className="absolute top-0 -translate-x-1/2 transition-all duration-500 flex flex-col items-center"
                          style={{ left: `${sumMarkerPercent}%` }}
                        >
                          <span className="font-num bg-slate-900 text-white text-xs font-black px-2.5 py-0.5 rounded-full shadow">
                            내 합계 {analysisReport.sum}
                          </span>
                          <span className="w-0 h-0 border-l-4 border-r-4 border-t-4 border-l-transparent border-r-transparent border-t-slate-900" />
                        </div>

                        {/* 전체 구간 바 */}
                        <div className="h-4 w-full bg-slate-100 rounded-full relative overflow-hidden border border-slate-200/70">
                          {/* 황금구간 하이라이트 (120~160) */}
                          <div
                            className="absolute top-0 bottom-0 bg-gradient-to-r from-emerald-300 via-emerald-400 to-teal-400 rounded-full opacity-90"
                            style={{
                              left: `${goldenStartPercent}%`,
                              width: `${goldenWidthPercent}%`,
                            }}
                          />
                        </div>

                        {/* 핀 점 */}
                        <div
                          className="absolute top-[26px] -translate-x-1/2 w-5 h-5 rounded-full bg-white border-[4px] border-slate-900 shadow-md transition-all duration-500"
                          style={{ left: `${sumMarkerPercent}%` }}
                        />

                        {/* 눈금 라벨 */}
                        <div className="flex justify-between text-[11px] font-bold text-slate-400 mt-2">
                          <span>21 (최소)</span>
                          <span className="text-emerald-600 font-extrabold">
                            ✨ 황금구간 120 ~ 160 (당첨의 72%)
                          </span>
                          <span>255 (최대)</span>
                        </div>
                      </div>
                    </div>

                    {/* 3. 홀짝 & 고저 & 번호대 분포 & 연번/끝수 시각화 카드 그리드 */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* 홀짝 비율 카드 */}
                      <div className="bg-white border border-slate-200/80 rounded-3xl p-4 sm:p-5 shadow-[0_6px_20px_rgba(15,23,42,0.04)]">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-extrabold text-slate-500">⚖️ 홀짝 밸런스</span>
                          <span className="font-num text-xs font-black text-sky-600 bg-sky-50 px-2 py-0.5 rounded-full">
                            {analysisReport.oddEvenScore}/25점
                          </span>
                        </div>
                        <div className="flex items-baseline gap-2">
                          <span className="font-num text-2xl font-black text-slate-900">
                            홀 {analysisReport.oddCount} : 짝 {analysisReport.evenCount}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-slate-500 mt-1">
                          {analysisReport.oddEvenComment}
                        </p>
                        {/* 6칸 컬러 비주얼 블록 */}
                        <div className="grid grid-cols-6 gap-1.5 mt-3">
                          {Array.from({ length: 6 }).map((_, i) => (
                            <div
                              key={i}
                              className={`h-6 rounded-lg flex items-center justify-center text-[10px] font-black text-white shadow-xs ${
                                i < analysisReport.oddCount ? 'bg-sky-500' : 'bg-rose-400'
                              }`}
                            >
                              {i < analysisReport.oddCount ? '홀' : '짝'}
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* 고저 비율 카드 */}
                      <div className="bg-white border border-slate-200/80 rounded-3xl p-4 sm:p-5 shadow-[0_6px_20px_rgba(15,23,42,0.04)]">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-extrabold text-slate-500">📊 낮은 수 : 높은 수</span>
                          <span className="font-num text-xs font-black text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                            {analysisReport.lowHighScore}/20점
                          </span>
                        </div>
                        <div className="flex items-baseline gap-2">
                          <span className="font-num text-2xl font-black text-slate-900">
                            저 {analysisReport.lowCount} : 고 {analysisReport.highCount}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-slate-500 mt-1">
                          {analysisReport.lowHighComment}
                        </p>
                        <div className="grid grid-cols-6 gap-1.5 mt-3">
                          {Array.from({ length: 6 }).map((_, i) => (
                            <div
                              key={i}
                              className={`h-6 rounded-lg flex items-center justify-center text-[10px] font-black text-white shadow-xs ${
                                i < analysisReport.lowCount ? 'bg-emerald-500' : 'bg-violet-500'
                              }`}
                            >
                              {i < analysisReport.lowCount ? '저' : '고'}
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* 번호대(색상별) 분포 미니 막대 차트 */}
                      <div className="bg-white border border-slate-200/80 rounded-3xl p-4 sm:p-5 shadow-[0_6px_20px_rgba(15,23,42,0.04)]">
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-xs font-extrabold text-slate-500">🎨 색상대별 분포</span>
                          <span className="text-[11px] font-bold text-slate-400">골고루 퍼질수록 좋아요</span>
                        </div>
                        <div className="grid grid-cols-5 gap-2 items-end h-20 pt-2">
                          {analysisReport.sections.map((sec) => {
                            const heightPct = sec.count === 0 ? 12 : Math.min(100, (sec.count / 4) * 100);
                            return (
                              <div key={sec.label} className="flex flex-col items-center gap-1 h-full justify-end">
                                <span className="font-num text-[11px] font-black text-slate-700">
                                  {sec.count}개
                                </span>
                                <div className="w-full bg-slate-100 rounded-xl h-12 flex items-end overflow-hidden p-0.5">
                                  <div
                                    className={`w-full rounded-lg transition-all duration-500 ${
                                      sec.count > 0 ? sec.color : 'bg-slate-200'
                                    }`}
                                    style={{ height: `${heightPct}%` }}
                                  />
                                </div>
                                <span className="text-[10px] font-bold text-slate-500">{sec.label}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* 연속번호 & 끝자리 다양성 카드 */}
                      <div className="bg-white border border-slate-200/80 rounded-3xl p-4 sm:p-5 shadow-[0_6px_20px_rgba(15,23,42,0.04)] flex flex-col justify-between">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-extrabold text-slate-500">🔗 연속번호 & 끝자리</span>
                          <span className="font-num text-xs font-black text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full">
                            {analysisReport.consecutiveScore + analysisReport.lastDigitScore}/25점
                          </span>
                        </div>
                        <div className="space-y-2 my-1">
                          <div className="flex items-center justify-between bg-slate-50 rounded-2xl px-3 py-2">
                            <span className="text-xs font-bold text-slate-500">연속된 번호</span>
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-black text-slate-900">
                                {analysisReport.consecutivePairs}쌍
                              </span>
                              {analysisReport.consecutiveSets.length > 0 && (
                                <span className="text-[11px] font-extrabold text-rose-600 bg-rose-100 px-2 py-0.5 rounded-full">
                                  {analysisReport.consecutiveSets.join(', ')}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center justify-between bg-slate-50 rounded-2xl px-3 py-2">
                            <span className="text-xs font-bold text-slate-500">서로 다른 끝자리</span>
                            <span className="text-xs font-black text-slate-900">
                              {analysisReport.uniqueLastDigits}개{' '}
                              <span className="text-emerald-600 font-bold">
                                ({analysisReport.uniqueLastDigits >= 5 ? '아주 다양해요!' : '보통'})
                              </span>
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* 4. 역대 당첨 시뮬레이션 결과 카드 */}
                    {historyMatchReport && (
                      <div className="bg-white border border-slate-200/80 rounded-3xl p-5 shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                          <div className="flex items-center gap-2">
                            <span className="w-8 h-8 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center">
                              <Trophy className="w-4 h-4" />
                            </span>
                            <div>
                              <h4 className="text-sm font-black text-slate-900">
                                만약 과거에 이 번호를 샀다면?
                              </h4>
                              <p className="text-[11px] text-slate-400 font-medium">
                                최근 {historyData.length}개 회차와 바로 대조해 봤어요
                              </p>
                            </div>
                          </div>
                          <span className="text-xs font-black text-amber-800 bg-amber-100/90 px-3 py-1 rounded-full">
                            {historyMatchReport.bestRank}
                          </span>
                        </div>

                        <div className="grid grid-cols-5 gap-2 text-center">
                          {[
                            { label: '1등 🥇', count: historyMatchReport.firstRank.length, active: 'bg-amber-50 border-amber-300 text-amber-700' },
                            { label: '2등 🥈', count: historyMatchReport.secondRank.length, active: 'bg-sky-50 border-sky-300 text-sky-700' },
                            { label: '3등 🥉', count: historyMatchReport.thirdRank.length, active: 'bg-emerald-50 border-emerald-300 text-emerald-700' },
                            { label: '4등 🎉', count: historyMatchReport.fourthRank.length, active: 'bg-violet-50 border-violet-300 text-violet-700' },
                            { label: '5등 🍀', count: historyMatchReport.fifthRank.length, active: 'bg-rose-50 border-rose-300 text-rose-700' },
                          ].map((rankBox) => (
                            <div
                              key={rankBox.label}
                              className={`p-2.5 rounded-2xl border transition ${
                                rankBox.count > 0
                                  ? rankBox.active
                                  : 'bg-slate-50/80 border-slate-100 text-slate-400'
                              }`}
                            >
                              <div className="text-[11px] font-bold">{rankBox.label}</div>
                              <div className="font-num text-lg sm:text-xl font-black mt-0.5">
                                {rankBox.count}회
                              </div>
                            </div>
                          ))}
                        </div>

                        {historyMatchReport.detailList.length > 0 ? (
                          <div className="mt-3 max-h-36 overflow-y-auto pr-1 space-y-1.5 text-xs">
                            {historyMatchReport.detailList.map((match, idx) => (
                              <div
                                key={idx}
                                className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-slate-100"
                              >
                                <span className="font-bold text-slate-700">
                                  제 {match.round}회{' '}
                                  <span className="text-slate-400 font-medium">({match.date})</span>
                                </span>
                                <div className="flex items-center gap-2">
                                  <span className="text-slate-500 font-medium">
                                    {match.matchCount}개 일치{match.bonusMatched ? ' +보너스' : ''}
                                  </span>
                                  <span className="px-2 py-0.5 rounded-full font-black text-[11px] bg-amber-100 text-amber-800">
                                    {match.rank}등
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="mt-3 text-xs font-medium text-slate-500 bg-slate-50 rounded-2xl py-2.5 text-center">
                            최근 {historyData.length}개 회차에서 5등 이상 당첨 이력이 없는 따끈따끈한 신규 조합이에요! ✨
                          </div>
                        )}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="bg-white border-2 border-dashed border-amber-200 rounded-3xl p-10 text-center flex flex-col items-center justify-center min-h-[360px]">
                    <div className="w-16 h-16 rounded-3xl bg-amber-100 text-3xl flex items-center justify-center mb-3 shadow-sm">
                      🎯
                    </div>
                    <h3 className="text-lg font-black text-slate-900">
                      번호를 6개 채워주세요!
                    </h3>
                    <p className="text-sm text-slate-500 max-w-sm mt-1.5 leading-relaxed">
                      왼쪽 마킹판에서 마음에 드는 숫자를 누르거나, 상단의 <strong>[반자동 채우기]</strong> · <strong>[완전 랜덤]</strong> 버튼을 꾹 눌러보세요.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ========================================================
            TAB 2: AI 번호 뽑기 (확률 기반 추천기)
           ======================================================== */}
        {activeTab === 'recommend' && (
          <div className="space-y-6">
            {/* 전략 선택 컨트롤 카드 */}
            <div className="bg-white border border-sky-100 rounded-3xl p-5 sm:p-6 shadow-[0_10px_30px_rgba(14,165,233,0.07)]">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-sky-600 bg-sky-50 px-3 py-1 rounded-full border border-sky-100 mb-1.5">
                    <span>✨</span>
                    <span>맞춤 행운 뽑기</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                    원하는 스타일로 행운 번호를 뽑아보세요!
                  </h2>
                </div>

                {/* 게임 수량 선택 */}
                <div className="flex items-center gap-1.5 bg-slate-100 p-1.5 rounded-2xl self-start md:self-auto">
                  <span className="text-xs text-slate-500 font-bold px-2">게임 수</span>
                  {[1, 3, 5].map((cnt) => (
                    <button
                      key={cnt}
                      onClick={() => setGameCount(cnt)}
                      className={`px-3.5 py-1.5 text-xs font-black rounded-xl transition ${
                        gameCount === cnt
                          ? 'bg-sky-500 text-white shadow-sm'
                          : 'text-slate-600 hover:bg-white'
                      }`}
                    >
                      {cnt}게임
                    </button>
                  ))}
                </div>
              </div>

              {/* 4가지 전략 선택 카드 */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {[
                  {
                    id: 'balanced',
                    icon: Scale,
                    title: '황금비율 밸런스',
                    badge: '인기 1위',
                    desc: '총합 120~160, 홀짝 균형을 꼼꼼히 맞춘 정석 추천',
                    activeBg: 'bg-sky-50 border-sky-400 ring-2 ring-sky-200',
                    iconBg: 'bg-sky-100 text-sky-600',
                  },
                  {
                    id: 'hot',
                    icon: Flame,
                    title: '대세 핫 넘버',
                    badge: '기세 몰이',
                    desc: '역대와 최근 회차에서 자주 얼굴을 비춘 인기 공 위주',
                    activeBg: 'bg-rose-50 border-rose-400 ring-2 ring-rose-200',
                    iconBg: 'bg-rose-100 text-rose-600',
                  },
                  {
                    id: 'cold',
                    icon: Snowflake,
                    title: '반전 콜드 넘버',
                    badge: '숨은 진주',
                    desc: '요즘 뜸했던 미출현 번호들의 깜짝 등장을 노리는 전략',
                    activeBg: 'bg-cyan-50 border-cyan-400 ring-2 ring-cyan-200',
                    iconBg: 'bg-cyan-100 text-cyan-600',
                  },
                  {
                    id: 'smart',
                    icon: Cpu,
                    title: 'AI 스마트 믹스',
                    badge: '밸런스 조합',
                    desc: '핫 넘버 3개 + 콜드 넘버 2개 + 행운 1개를 조화롭게 배합',
                    activeBg: 'bg-violet-50 border-violet-400 ring-2 ring-violet-200',
                    iconBg: 'bg-violet-100 text-violet-600',
                  },
                ].map((strat) => {
                  const IconComp = strat.icon;
                  const isActive = recommendAlgorithm === strat.id;
                  return (
                    <button
                      key={strat.id}
                      onClick={() => setRecommendAlgorithm(strat.id)}
                      className={`text-left p-4 rounded-2xl border-2 transition-all active:scale-[0.98] ${
                        isActive
                          ? strat.activeBg
                          : 'bg-slate-50/70 border-slate-100 hover:border-slate-300 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2.5">
                        <span className={`w-9 h-9 rounded-xl flex items-center justify-center ${strat.iconBg}`}>
                          <IconComp className="w-5 h-5" />
                        </span>
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                            isActive ? 'bg-slate-900 text-white' : 'bg-white text-slate-500 border border-slate-200'
                          }`}
                        >
                          {isActive ? '선택됨 ✓' : strat.badge}
                        </span>
                      </div>
                      <h4 className="text-sm font-black text-slate-900">{strat.title}</h4>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">{strat.desc}</p>
                    </button>
                  );
                })}
              </div>

              {/* 생성 실행 CTA 버튼 */}
              <div className="mt-6 flex justify-center">
                <button
                  onClick={handleGenerateRecommendation}
                  disabled={isGenerating}
                  className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500 hover:brightness-105 text-white font-black text-sm sm:text-base rounded-2xl shadow-lg shadow-sky-300/60 flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-50"
                >
                  <Sparkles className={`w-5 h-5 ${isGenerating ? 'animate-spin' : ''}`} />
                  <span>
                    {isGenerating
                      ? '행운의 공을 굴리는 중이에요...'
                      : `🎰 선택한 전략으로 ${gameCount}게임 바로 뽑기!`}
                  </span>
                </button>
              </div>
            </div>

            {/* 생성된 로또 티켓 카드 리스트 */}
            <div className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  뽑아낸 행운 티켓
                </h3>
                <span className="text-xs font-semibold text-slate-400">
                  마음에 드는 조합은 분석기로 보내 자세히 보세요!
                </span>
              </div>

              {generatedGames.map((game, index) => {
                const gameAnalysis = calculateLottoAnalysis(game);

                return (
                  <div
                    key={index}
                    className="bg-white border border-slate-200/80 hover:border-sky-300 rounded-3xl p-4 sm:p-5 shadow-[0_6px_22px_rgba(15,23,42,0.04)] transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                      {/* 게임 알파벳 티켓 라벨 */}
                      <div className="flex items-center gap-2">
                        <span className="font-num w-9 h-9 rounded-2xl bg-gradient-to-br from-sky-100 to-indigo-100 text-indigo-700 font-black text-sm flex items-center justify-center border border-indigo-200/70">
                          {String.fromCharCode(65 + index)}
                        </span>
                        <span className="text-xs font-bold text-slate-500 sm:hidden">게임</span>
                      </div>

                      {/* 6개 로또 볼 (좁은 모바일에서도 1줄 유지) */}
                      <div className="grid grid-cols-6 gap-1.5 w-full sm:w-auto sm:flex sm:items-center sm:gap-2">
                        {game.map((num) => (
                          <div key={num} className="flex items-center justify-center">
                            <LottoBall number={num} size="md" responsive />
                          </div>
                        ))}
                      </div>

                      {/* 한눈에 보는 미니 요약 칩 */}
                      {gameAnalysis && (
                        <div className="flex items-center gap-1.5 flex-wrap text-xs">
                          <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-xl font-bold whitespace-nowrap break-keep">
                            합 <span className="font-num font-black">{gameAnalysis.sum}</span>
                          </span>
                          <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-xl font-bold whitespace-nowrap break-keep">
                            홀짝 <span className="font-num font-black">{gameAnalysis.oddEvenText}</span>
                          </span>
                          <span className={`px-2.5 py-1 rounded-xl font-black border whitespace-nowrap break-keep ${gameAnalysis.gradeColor}`}>
                            {gameAnalysis.gradeEmoji} {gameAnalysis.totalScore}점 ({gameAnalysis.grade})
                          </span>
                        </div>
                      )}
                    </div>

                    {/* 액션 버튼 */}
                    <div className="flex items-center gap-1.5 sm:gap-2 self-end lg:self-center">
                      <button
                        onClick={() => openQrModal('ticket', game)}
                        className="px-2.5 sm:px-3 py-2 bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-extrabold rounded-xl border border-sky-200 flex items-center gap-1 transition whitespace-nowrap break-keep"
                        title="이 게임 번호를 QR 티켓으로 공유"
                      >
                        <QrCode className="w-3.5 h-3.5 shrink-0" />
                        <span>QR</span>
                      </button>
                      <button
                        onClick={() => copyToClipboard(game, `게임 ${String.fromCharCode(65 + index)}`)}
                        className="px-3 sm:px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold rounded-xl flex items-center gap-1.5 transition whitespace-nowrap break-keep"
                      >
                        <Copy className="w-3.5 h-3.5 shrink-0" />
                        <span>복사</span>
                      </button>
                      <button
                        onClick={() => loadIntoAnalyzer(game)}
                        className="px-3 sm:px-3.5 py-2 bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-black rounded-xl flex items-center gap-1.5 transition whitespace-nowrap break-keep"
                      >
                        <span>분석기로 보내기</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ========================================================
            TAB 3: 역대 로또 당첨번호 히스토리
           ======================================================== */}
        {activeTab === 'history' && (
          <div className="space-y-6">
            {/* 검색 및 1~45 미니 번호판 필터 카드 */}
            <div className="bg-white border border-emerald-100 rounded-3xl p-5 sm:p-6 shadow-[0_10px_30px_rgba(16,185,129,0.06)] space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-100 mb-1.5">
                    <span>📅</span>
                    <span>동행복권 공식 기록</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                    역대 당첨 번호 모아보기
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1">
                    원하는 번호를 여러 개 선택하면 <strong>모두 함께 당첨된 회차(AND 조건)</strong>를 바로 찾아줘요!
                  </p>
                </div>

                {/* 우측 컨트롤: 회차 검색 + 보너스 포함 토글 + 필터 초기화 */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="회차 검색 (예: 1, 1~10)"
                      value={searchRound}
                      onChange={(e) => setSearchRound(e.target.value)}
                      className="bg-slate-50 border border-slate-200 rounded-2xl pl-9 pr-8 py-2 text-xs font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-400 focus:bg-white w-44 sm:w-48"
                    />
                    {searchRound && (
                      <button
                        type="button"
                        onClick={() => setSearchRound('')}
                        title="검색어 지우기"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* 보너스 번호 포함/제외 토글 스위치 */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={includeBonusInFilter}
                    onClick={() => setIncludeBonusInFilter((prev) => !prev)}
                    className={`flex items-center gap-2 rounded-2xl border px-3 py-2 text-xs font-extrabold transition ${
                      includeBonusInFilter
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-slate-50 text-slate-500'
                    }`}
                  >
                    <span>보너스 {includeBonusInFilter ? '포함' : '제외'}</span>
                    <span
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                        includeBonusInFilter ? 'bg-emerald-500' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                          includeBonusInFilter ? 'translate-x-[18px]' : 'translate-x-0.5'
                        }`}
                      />
                    </span>
                  </button>

                  {/* 필터 초기화 버튼 */}
                  <button
                    type="button"
                    onClick={resetHistoryFilters}
                    disabled={!searchRound && filterBalls.length === 0 && includeBonusInFilter}
                    className="flex items-center gap-1.5 text-xs font-extrabold bg-rose-50 text-rose-600 border border-rose-200 px-3 py-2 rounded-2xl hover:bg-rose-100 disabled:opacity-40 disabled:hover:bg-rose-50 transition active:scale-95"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>필터 초기화</span>
                  </button>
                </div>
              </div>

              {/* 1~45 컴팩트 미니 번호판 필터 (9열 x 5행 = 색상대별 9개씩 정렬) */}
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5 font-extrabold text-slate-600">
                    <Filter className="w-3.5 h-3.5 text-emerald-500" />
                    <span>1~45 다중 번호 필터</span>
                    <span className="text-[11px] font-semibold text-slate-400">
                      (클릭하여 선택/해제 · 동시 출현 AND 조건)
                    </span>
                  </div>

                  {/* 필터링 결과 건수 배지 */}
                  <div className="flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 px-3 py-1 text-xs font-extrabold text-emerald-800">
                    <span>검색 결과</span>
                    <span className="font-num text-sm font-black text-emerald-600">
                      {filteredHistory.length}회
                    </span>
                    <span className="text-[11px] font-semibold text-emerald-600/70">
                      / 전체 {historyData.length}회
                    </span>
                  </div>
                </div>

                {/* 선택된 번호 조건 칩 미리보기 */}
                {filterBalls.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-emerald-50/60 border border-emerald-100 px-3 py-2 text-xs">
                    <span className="font-extrabold text-emerald-800 mr-1">
                      선택 조건 ({filterBalls.length}개 모두 포함):
                    </span>
                    {filterBalls.map((num) => {
                      const config = getBallColorConfig(num);
                      return (
                        <button
                          key={num}
                          onClick={() => toggleFilterBall(num)}
                          className={`font-num inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-black shadow-xs transition hover:opacity-85 ${config.bg} ${config.text}`}
                          title={`${num}번 필터 해제`}
                        >
                          <span>{num}</span>
                          <X className="w-3 h-3 opacity-80" />
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* 9열 x 5행 컴팩트 미니 번호판 (각 행이 노랑/파랑/빨강/회색/초록 9개 구간과 일치) */}
                <div className="grid grid-cols-9 gap-1 sm:gap-1.5 p-2.5 sm:p-3 rounded-2xl bg-slate-50/90 border border-slate-100">
                  {Array.from({ length: 45 }, (_, i) => i + 1).map((num) => {
                    const isActive = filterBalls.includes(num);
                    const config = getBallColorConfig(num);
                    return (
                      <button
                        key={num}
                        type="button"
                        onClick={() => toggleFilterBall(num)}
                        className={`font-num h-8 sm:h-9 rounded-xl text-xs font-black transition-all duration-150 relative flex items-center justify-center active:scale-90 ${
                          isActive
                            ? `${config.bg} ${config.text} shadow-sm ring-2 ring-emerald-400 scale-[0.97]`
                            : `bg-white text-slate-700 border border-slate-200/80 ${config.softBg}`
                        }`}
                        title={`${num}번 ${isActive ? '선택 해제' : '필터에 추가'}`}
                      >
                        {!isActive && (
                          <span
                            className={`absolute top-1 right-1 w-1.5 h-1.5 rounded-full opacity-55 ${config.dot}`}
                          />
                        )}
                        {num}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 히스토리 카드 리스트 */}
            <div className="space-y-3">
              {filteredHistory.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-3xl p-10 text-center space-y-3">
                  <div className="text-sm font-bold text-slate-500">
                    선택한 조건에 모두 일치하는 회차가 아직 없어요 😅
                  </div>
                  <p className="text-xs text-slate-400">
                    번호 개수를 줄이거나 보너스 포함 옵션을 변경해 보세요.
                  </p>
                  <button
                    type="button"
                    onClick={resetHistoryFilters}
                    className="inline-flex items-center gap-1.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 px-4 py-2 text-xs font-black text-white shadow-sm transition active:scale-95"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>필터 초기화하기</span>
                  </button>
                </div>
              ) : (
                <>
                  {filteredHistory.slice(0, visibleHistoryCount).map((item) => {
                    const sum = item.numbers.reduce((a, b) => a + b, 0);
                    const odd = item.numbers.filter((n) => n % 2 !== 0).length;
                    const even = 6 - odd;
                    const low = item.numbers.filter((n) => n <= 22).length;
                    const high = 6 - low;

                    return (
                      <div
                        key={item.round}
                        className="bg-white border border-slate-200/80 hover:border-emerald-300 rounded-3xl p-4 sm:p-5 shadow-[0_6px_20px_rgba(15,23,42,0.03)] transition flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                      >
                        {/* 회차 및 날짜 */}
                        <div className="flex items-center gap-3.5">
                          <div className="bg-emerald-50 border border-emerald-200/70 px-3.5 py-2 rounded-2xl text-center min-w-[78px]">
                            <span className="text-[10px] text-emerald-700 font-bold block">제</span>
                            <span className="font-num text-lg font-black text-emerald-700 leading-tight">
                              {item.round}
                            </span>
                            <span className="text-[10px] text-emerald-700 font-bold block">회차</span>
                          </div>
                          <div>
                            <div className="text-xs text-slate-500 font-bold">{item.date} 추첨</div>
                            <div className="flex items-center gap-1.5 mt-1.5 flex-wrap text-[11px]">
                              <span className="bg-amber-50 text-amber-800 px-2 py-0.5 rounded-lg font-bold">
                                합 <strong className="font-num">{sum}</strong>
                              </span>
                              <span className="bg-sky-50 text-sky-800 px-2 py-0.5 rounded-lg font-bold">
                                홀짝 <strong className="font-num">{odd}:{even}</strong>
                              </span>
                              <span className="bg-violet-50 text-violet-800 px-2 py-0.5 rounded-lg font-bold">
                                고저 <strong className="font-num">{low}:{high}</strong>
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* 당첨 번호 6개 + 보너스 번호 */}
                        <div className="flex items-center gap-2 flex-wrap">
                          {item.numbers.map((num) => {
                            const isMatched = filterBalls.includes(num);
                            return (
                              <button
                                key={num}
                                onClick={() => toggleFilterBall(num)}
                                className={`cursor-pointer focus:outline-none rounded-full transition ${
                                  isMatched ? 'ring-2 ring-emerald-500 ring-offset-2' : ''
                                }`}
                                title={`${num}번 필터 ${isMatched ? '해제' : '추가'}`}
                              >
                                <LottoBall number={num} size="md" />
                              </button>
                            );
                          })}
                          <span className="text-slate-400 font-black px-1 text-base">+</span>
                          <button
                            onClick={() => toggleFilterBall(item.bonus)}
                            className={`cursor-pointer focus:outline-none rounded-full transition ${
                              includeBonusInFilter && filterBalls.includes(item.bonus)
                                ? 'ring-2 ring-emerald-500 ring-offset-2'
                                : ''
                            }`}
                            title={`보너스 번호 ${item.bonus}번 필터 토글`}
                          >
                            <LottoBall number={item.bonus} size="md" isBonus={true} />
                          </button>
                        </div>

                        {/* 내 분석기로 불러오기 */}
                        <button
                          onClick={() => loadIntoAnalyzer(item.numbers)}
                          className="self-end lg:self-center px-3.5 py-2 bg-slate-100 hover:bg-emerald-100 hover:text-emerald-800 text-xs font-extrabold text-slate-700 rounded-xl flex items-center gap-1.5 transition"
                        >
                          <span>이 번호 분석</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}

                  {/* 더 보기 페이지네이션 컨트롤 (1,253회차 전체 빠른 렌더링 유지) */}
                  {filteredHistory.length > visibleHistoryCount && (
                    <div className="flex flex-wrap items-center justify-center gap-2.5 pt-3">
                      <button
                        type="button"
                        onClick={() => setVisibleHistoryCount((prev) => prev + 50)}
                        className="rounded-2xl bg-emerald-500 hover:bg-emerald-600 px-5 py-2.5 text-xs font-black text-white shadow-sm transition active:scale-95"
                      >
                        50개 회차 더 보기 ({visibleHistoryCount} / {filteredHistory.length}회 표시 중)
                      </button>
                      <button
                        type="button"
                        onClick={() => setVisibleHistoryCount(filteredHistory.length)}
                        className="rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2.5 text-xs font-extrabold text-slate-600 transition active:scale-95"
                      >
                        전체 {filteredHistory.length}회 모두 보기
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* ========================================================
            TAB 4: 1~45 번호별 통계 & 시각화 차트
           ======================================================== */}
        {activeTab === 'stats' && (
          <div className="space-y-6">
            {/* 상단 Hot Top 5 / Cold Bottom 5 포디엄 카드 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* 최다 출현 Top 5 */}
              <div className="bg-gradient-to-br from-white via-rose-50/40 to-amber-50/50 border border-rose-200/70 rounded-3xl p-5 sm:p-6 shadow-[0_8px_28px_rgba(244,63,94,0.06)]">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <span className="w-8 h-8 rounded-2xl bg-rose-100 text-rose-500 flex items-center justify-center">
                      <Flame className="w-5 h-5" />
                    </span>
                    <div>
                      <h3 className="text-base font-black text-slate-900">가장 많이 나온 단골 번호</h3>
                      <p className="text-[11px] font-semibold text-slate-400">역대 최다 출현 TOP 5</p>
                    </div>
                  </div>
                  <span className="text-[11px] font-black text-rose-600 bg-rose-100 px-2.5 py-1 rounded-full">
                    🔥 HOT 5
                  </span>
                </div>

                <div className="grid grid-cols-5 gap-2 text-center items-end">
                  {top5Balls.map((item, idx) => (
                    <div
                      key={item.num}
                      className="bg-white/95 p-2.5 rounded-2xl border border-rose-100 shadow-xs flex flex-col items-center"
                    >
                      <span className="text-[10px] font-black text-rose-500 mb-1.5">
                        {idx === 0 ? '👑 1위' : `${idx + 1}위`}
                      </span>
                      <LottoBall number={item.num} size="md" />
                      <span className="font-num text-xs font-black text-slate-800 mt-2">
                        {item.count}회
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 최소 출현 Bottom 5 */}
              <div className="bg-gradient-to-br from-white via-sky-50/40 to-cyan-50/50 border border-sky-200/70 rounded-3xl p-5 sm:p-6 shadow-[0_8px_28px_rgba(14,165,233,0.06)]">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <span className="w-8 h-8 rounded-2xl bg-sky-100 text-sky-500 flex items-center justify-center">
                      <Snowflake className="w-5 h-5" />
                    </span>
                    <div>
                      <h3 className="text-base font-black text-slate-900">가장 아껴둔 희귀 번호</h3>
                      <p className="text-[11px] font-semibold text-slate-400">역대 최저 출현 BOTTOM 5</p>
                    </div>
                  </div>
                  <span className="text-[11px] font-black text-sky-600 bg-sky-100 px-2.5 py-1 rounded-full">
                    ❄️ COLD 5
                  </span>
                </div>

                <div className="grid grid-cols-5 gap-2 text-center items-end">
                  {bottom5Balls.map((item, idx) => (
                    <div
                      key={item.num}
                      className="bg-white/95 p-2.5 rounded-2xl border border-sky-100 shadow-xs flex flex-col items-center"
                    >
                      <span className="text-[10px] font-black text-sky-500 mb-1.5">
                        {45 - idx}위
                      </span>
                      <LottoBall number={item.num} size="md" />
                      <span className="font-num text-xs font-black text-slate-800 mt-2">
                        {item.count}회
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 색상대(번호대)별 누적 출현 비중 바 */}
            <div className="bg-white border border-slate-200/80 rounded-3xl p-5 sm:p-6 shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
              <div className="flex items-center justify-between mb-1">
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <span>🎨</span>
                  색상대(번호대)별 누적 출현 비율
                </h3>
              </div>
              <p className="text-xs text-slate-500 mb-4">
                1~45번 공을 9개씩 5개 색상 구간으로 균등하게 나누어 누적 출현 비중을 비교해 보세요.
              </p>

              {/* 컬러풀 스택 프로그레스 바 */}
              <div className="h-9 w-full rounded-2xl overflow-hidden flex shadow-inner bg-slate-100 p-1 gap-1">
                {[
                  { label: '노랑 (1~9)', val: colorGroupStats.yellow, cls: 'bg-amber-400 text-amber-950' },
                  { label: '파랑 (10~18)', val: colorGroupStats.blue, cls: 'bg-sky-500 text-white' },
                  { label: '빨강 (19~27)', val: colorGroupStats.red, cls: 'bg-rose-500 text-white' },
                  { label: '회색 (28~36)', val: colorGroupStats.gray, cls: 'bg-slate-500 text-white' },
                  { label: '초록 (37~45)', val: colorGroupStats.green, cls: 'bg-emerald-500 text-white' },
                ].map((seg) => {
                  const pct = (seg.val / colorGroupStats.total) * 100;
                  return (
                    <div
                      key={seg.label}
                      className={`font-num rounded-xl flex items-center justify-center text-xs font-black transition-all hover:brightness-105 ${seg.cls}`}
                      style={{ width: `${pct}%` }}
                      title={`${seg.label}: ${pct.toFixed(1)}% (${seg.val}회)`}
                    >
                      {pct.toFixed(1)}%
                    </div>
                  );
                })}
              </div>

              {/* 범례 칩 (9개씩 균등 5구간) */}
              <div className="flex flex-wrap gap-2 mt-4 text-xs font-bold">
                <span className="flex items-center gap-1.5 bg-amber-50 text-amber-800 px-3 py-1 rounded-full">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  1~9번 · {colorGroupStats.yellow}회
                </span>
                <span className="flex items-center gap-1.5 bg-sky-50 text-sky-800 px-3 py-1 rounded-full">
                  <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
                  10~18번 · {colorGroupStats.blue}회
                </span>
                <span className="flex items-center gap-1.5 bg-rose-50 text-rose-800 px-3 py-1 rounded-full">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                  19~27번 · {colorGroupStats.red}회
                </span>
                <span className="flex items-center gap-1.5 bg-slate-100 text-slate-700 px-3 py-1 rounded-full">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-500" />
                  28~36번 · {colorGroupStats.gray}회
                </span>
                <span className="flex items-center gap-1.5 bg-emerald-50 text-emerald-800 px-3 py-1 rounded-full">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  37~45번 · {colorGroupStats.green}회
                </span>
              </div>
            </div>

            {/* 1~45 전체 번호별 누적 출현 빈도수 인터랙티브 그리드 */}
            <div className="bg-white border border-slate-200/80 rounded-3xl p-5 sm:p-6 shadow-[0_8px_28px_rgba(15,23,42,0.04)]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <div>
                  <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                    <ArrowUpDown className="w-4 h-4 text-violet-500" />
                    1~45 전체 번호 출현 랭킹 & 차트
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    1회~{historyData[0]?.round || 1253}회 전체({historyData.length}개 회차) 실시간 누적 빈도예요 (평균 약 {avgStatCount}회)
                  </p>
                </div>

                {/* 정렬 전환 버튼 */}
                <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-2xl self-start sm:self-auto">
                  {[
                    { id: 'num' as const, label: '번호순' },
                    { id: 'desc' as const, label: '🔥 많은 순' },
                    { id: 'asc' as const, label: '❄️ 적은 순' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => setStatsSortBy(opt.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${
                        statsSortBy === opt.id
                          ? 'bg-violet-500 text-white shadow-sm'
                          : 'text-slate-600 hover:bg-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                {sortedAllStats.map(({ num, count }) => {
                  // 최소~최대 차이를 직관적으로 볼 수 있도록 상대 스케일 계산 (20% ~ 100%)
                  const span = Math.max(1, maxStatCount - minStatCount);
                  const relativeRatio = 20 + ((count - minStatCount) / span) * 80;
                  const isHigh = count >= avgStatCount + 8;
                  const isLow = count <= avgStatCount - 8;

                  return (
                    <div
                      key={num}
                      className="bg-slate-50/70 hover:bg-white p-3 rounded-2xl border border-slate-100 hover:border-violet-200 hover:shadow-sm transition flex flex-col gap-2"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <LottoBall number={num} size="sm" />
                          <div>
                            <div className="font-num text-sm font-black text-slate-900">{count}회</div>
                            <div className="text-[10px] font-extrabold">
                              {isHigh ? (
                                <span className="text-rose-500">🔥 단골 번호</span>
                              ) : isLow ? (
                                <span className="text-sky-500">❄️ 희귀 번호</span>
                              ) : (
                                <span className="text-slate-400">✨ 평균 빈도</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* 직관적 가로 프로그레스 바 */}
                      <div className="w-full bg-slate-200/70 h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            isHigh
                              ? 'bg-gradient-to-r from-orange-400 to-rose-500'
                              : isLow
                              ? 'bg-gradient-to-r from-cyan-400 to-sky-500'
                              : 'bg-gradient-to-r from-amber-300 to-amber-400'
                          }`}
                          style={{ width: `${Math.min(100, relativeRatio)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* 밝고 깔끔한 푸터 영역 (모바일 플로팅 챗봇 버튼 여백 확보) */}
      <footer className="bg-white/80 border-t border-amber-100 pt-8 pb-24 sm:pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-2.5">
          <div className="inline-flex items-center justify-center gap-1.5 text-amber-700 bg-amber-50 px-3 py-1 rounded-full font-extrabold text-xs border border-amber-200/70">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>건전한 복권 문화 안내</span>
          </div>
          <p className="text-xs text-slate-500 max-w-2xl mx-auto leading-relaxed">
            로또 6/45의 모든 추첨은 매 회 독립시행으로 진행되며, 모든 조합의 수학적 당첨 확률(1/8,145,060)은 동일합니다. 본 서비스의 통계 차트와 AI 추천은 재미와 참고를 위해 제작되었으며 당첨을 보장하지 않습니다. 소소한 즐거움으로 건전하게 즐겨주세요! 🍀
          </p>
          <div className="text-[11px] text-slate-400 pt-2">
            © 2026 럭키 로또 6/45 AI 놀이터. All rights reserved.
          </div>
        </div>
      </footer>

      {/* 인터랙티브 QR 공유 모달 */}
      <QrShareModal
        isOpen={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        initialMode={qrModalMode}
        ticketNumbers={qrTicketNumbers}
        ticketScore={qrTicketAnalysis?.totalScore}
        ticketGrade={qrTicketAnalysis?.grade}
        ticketGradeEmoji={qrTicketAnalysis?.gradeEmoji}
        onPreviewAction={handlePreviewQrAction}
        onToast={showToast}
      />

      {/* QR 스캔(?action=lucky) 즉석 행운 추첨 팝업 */}
      {luckyDrawModal.isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 backdrop-blur-sm p-4"
          onClick={() =>
            !luckyDrawModal.isSpinning &&
            setLuckyDrawModal((prev) => ({ ...prev, isOpen: false }))
          }
        >
          <div
            className="relative w-full max-w-md overflow-hidden rounded-[32px] border-2 border-amber-200 bg-[#FFFDF7] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 상단 컬러 배너 */}
            <div className="bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 px-5 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xl">🎰</span>
                <div>
                  <h3 className="text-base font-black">오늘의 나만의 행운 번호!</h3>
                  <p className="text-[11px] font-medium text-amber-50">
                    QR 스캔 전용 · 즉석 행운 추첨
                  </p>
                </div>
              </div>
              {!luckyDrawModal.isSpinning && (
                <button
                  onClick={() =>
                    setLuckyDrawModal((prev) => ({ ...prev, isOpen: false }))
                  }
                  className="rounded-xl p-1.5 text-white/85 hover:bg-white/25"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>

            <div className="p-6 text-center space-y-5">
              {luckyDrawModal.isSpinning ? (
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-800 animate-pulse">
                    <Sparkles className="w-3.5 h-3.5 animate-spin text-orange-500" />
                    <span>두근두근! 행운볼을 굴리는 중...</span>
                  </div>
                  <p className="text-xs text-slate-500 font-medium">
                    과연 몇 점짜리 조합이 나올까요?
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className="text-3xl">
                    {luckyDrawAnalysis && luckyDrawAnalysis.totalScore >= 90
                      ? '🎉👑🎉'
                      : luckyDrawAnalysis && luckyDrawAnalysis.totalScore >= 80
                      ? '🌟🍀✨'
                      : '🎲🍀😊'}
                  </div>
                  <h4 className="text-xl font-black text-slate-900">
                    {luckyDrawAnalysis && luckyDrawAnalysis.totalScore >= 90
                      ? '대박! S등급 황금 조합 당첨!'
                      : luckyDrawAnalysis && luckyDrawAnalysis.totalScore >= 80
                      ? '오! 아주 탄탄한 A등급 조합!'
                      : '나만의 행운 번호가 뽑혔어요!'}
                  </h4>
                  {luckyDrawAnalysis && luckyDrawAnalysis.totalScore >= 90 && (
                    <p className="text-xs font-extrabold text-emerald-600">
                      🍀 역대 황금 통계에 딱 맞는 상위 S등급 조합이에요!
                    </p>
                  )}
                </div>
              )}

              {/* 추첨된 6개 볼 (좁은 화면에서도 1줄 유지) */}
              <div className="grid grid-cols-6 gap-1.5 sm:flex sm:items-center sm:justify-center sm:gap-2 py-3 px-2.5 rounded-3xl bg-white border-2 border-dashed border-amber-200 shadow-inner">
                {luckyDrawModal.numbers.map((num, idx) => (
                  <div
                    key={`${idx}-${num}`}
                    className={`flex items-center justify-center ${luckyDrawModal.isSpinning ? 'animate-bounce' : ''}`}
                    style={{ animationDelay: `${idx * 60}ms` }}
                  >
                    <LottoBall number={num} size="md" responsive />
                  </div>
                ))}
              </div>

              {/* 추첨 완료 후 점수 & 등급 결과 카드 */}
              {luckyDrawAnalysis && (
                <div className="rounded-2xl bg-slate-50 border border-slate-100 p-4 flex items-center justify-between gap-3">
                  <div className="text-left">
                    <div className="text-[11px] font-bold text-slate-400">통계 적합도 점수</div>
                    <div className="flex items-baseline gap-1.5 mt-0.5">
                      <span className="font-num text-3xl font-black text-slate-900">
                        {luckyDrawAnalysis.totalScore}
                      </span>
                      <span className="text-xs font-bold text-slate-400">/ 100점</span>
                    </div>
                  </div>
                  <div className="text-right space-y-1">
                    <span
                      className={`inline-block px-3 py-1 rounded-full text-xs font-black border ${luckyDrawAnalysis.gradeColor}`}
                    >
                      {luckyDrawAnalysis.gradeEmoji} {luckyDrawAnalysis.grade}등급
                    </span>
                    <div className="text-[11px] font-bold text-slate-500">
                      총합 {luckyDrawAnalysis.sum} · 홀짝 {luckyDrawAnalysis.oddEvenText}
                    </div>
                  </div>
                </div>
              )}

              {/* 하단 액션 버튼 */}
              {!luckyDrawModal.isSpinning && (
                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <button
                    onClick={startLuckyDrawExperience}
                    className="flex-1 flex items-center justify-center gap-1.5 rounded-2xl border border-amber-200 bg-amber-50 hover:bg-amber-100 py-3 text-xs font-extrabold text-amber-900 transition active:scale-95"
                  >
                    <Shuffle className="w-4 h-4" />
                    <span>한 번 더 뽑기!</span>
                  </button>
                  <button
                    onClick={() => {
                      const picked = [...luckyDrawModal.numbers].sort((a, b) => a - b);
                      setSelectedNumbers(picked);
                      setActiveTab('manual');
                      setLuckyDrawModal((prev) => ({ ...prev, isOpen: false }));
                      showToast('🎯 추첨된 행운 번호가 내 분석기에 적용됐어요!');
                    }}
                    className="flex-1 flex items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 py-3 text-xs font-black text-white shadow-md transition hover:brightness-105 active:scale-95"
                  >
                    <span>분석기에서 자세히 보기</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* AI 행운 친구 럭키봇 챗봇 위젯 */}
      <LottoChatbot
        historyData={chatbotHistoryData}
        selectedNumbers={selectedNumbers}
        onApplyNumbers={handleApplyChatbotNumbers}
        autoOpenTrigger={chatAutoOpenTrigger}
      />
    </div>
  );
}
