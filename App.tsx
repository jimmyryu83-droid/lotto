import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  Sparkles, 
  BarChart3, 
  History, 
  Dices, 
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
  ChevronRight,
  Shuffle,
  Loader2
} from 'lucide-react';
import { LottoChatbot, LottoDrawRecord } from './src/components/LottoChatbot';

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
 * 2. Vite 프록시(/api/lotto)를 통해 동행복권 특정 회차 데이터를 안전하게 가져옵니다. (CORS 에러 방지)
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
        firstPrzwnerCo: data.firstPrzwnerCo
      };
    }
  } catch (err) {
    console.warn(`[동행복권 API] ${drwNo}회차 조회 실패:`, err);
  }
  return null;
}


// 역대 실제 및 공인 기준 주요 최신 45개 회차 데이터셋
const LOTTO_HISTORY_DATA = [
  { round: 1140, date: '2024-10-05', numbers: [7, 10, 22, 29, 31, 38], bonus: 15 },
  { round: 1139, date: '2024-09-28', numbers: [5, 12, 15, 30, 37, 40], bonus: 18 },
  { round: 1138, date: '2024-09-21', numbers: [14, 16, 19, 20, 29, 34], bonus: 40 },
  { round: 1137, date: '2024-09-14', numbers: [4, 9, 12, 15, 33, 45], bonus: 26 },
  { round: 1136, date: '2024-09-07', numbers: [21, 24, 32, 34, 36, 42], bonus: 22 },
  { round: 1135, date: '2024-08-31', numbers: [1, 6, 13, 19, 21, 33], bonus: 4 },
  { round: 1134, date: '2024-08-24', numbers: [3, 7, 9, 13, 19, 24], bonus: 23 },
  { round: 1133, date: '2024-08-17', numbers: [13, 14, 20, 28, 29, 34], bonus: 23 },
  { round: 1132, date: '2024-08-10', numbers: [6, 7, 19, 28, 34, 41], bonus: 5 },
  { round: 1131, date: '2024-08-03', numbers: [1, 2, 6, 14, 27, 38], bonus: 33 },
  { round: 1130, date: '2024-07-27', numbers: [15, 19, 21, 25, 27, 28], bonus: 40 },
  { round: 1129, date: '2024-07-20', numbers: [5, 10, 11, 17, 28, 34], bonus: 22 },
  { round: 1128, date: '2024-07-13', numbers: [1, 5, 8, 16, 28, 33], bonus: 45 },
  { round: 1127, date: '2024-07-06', numbers: [10, 15, 24, 30, 31, 37], bonus: 44 },
  { round: 1126, date: '2024-06-29', numbers: [4, 5, 9, 11, 37, 40], bonus: 7 },
  { round: 1125, date: '2024-06-22', numbers: [6, 14, 25, 33, 40, 44], bonus: 30 },
  { round: 1124, date: '2024-06-15', numbers: [15, 19, 21, 32, 34, 40], bonus: 25 },
  { round: 1123, date: '2024-06-08', numbers: [13, 19, 21, 24, 34, 35], bonus: 26 },
  { round: 1122, date: '2024-06-01', numbers: [13, 19, 21, 26, 37, 43], bonus: 4 },
  { round: 1121, date: '2024-05-25', numbers: [6, 24, 31, 32, 38, 44], bonus: 8 },
  { round: 1120, date: '2024-05-18', numbers: [2, 19, 26, 31, 38, 41], bonus: 34 },
  { round: 1119, date: '2024-05-11', numbers: [1, 9, 12, 13, 20, 45], bonus: 3 },
  { round: 1118, date: '2024-05-04', numbers: [11, 13, 14, 15, 16, 45], bonus: 3 },
  { round: 1117, date: '2024-04-27', numbers: [3, 4, 9, 30, 33, 45], bonus: 13 },
  { round: 1116, date: '2024-04-20', numbers: [15, 16, 17, 25, 30, 31], bonus: 32 },
  { round: 1115, date: '2024-04-13', numbers: [7, 12, 23, 32, 34, 36], bonus: 8 },
  { round: 1114, date: '2024-04-06', numbers: [10, 16, 19, 32, 33, 38], bonus: 3 },
  { round: 1113, date: '2024-03-30', numbers: [11, 13, 20, 21, 32, 44], bonus: 8 },
  { round: 1112, date: '2024-03-23', numbers: [16, 20, 26, 36, 42, 44], bonus: 24 },
  { round: 1111, date: '2024-03-16', numbers: [3, 13, 30, 33, 43, 45], bonus: 4 },
  { round: 1110, date: '2024-03-09', numbers: [3, 7, 11, 20, 22, 41], bonus: 24 },
  { round: 1109, date: '2024-03-02', numbers: [10, 12, 13, 19, 33, 40], bonus: 2 },
  { round: 1108, date: '2024-02-24', numbers: [7, 19, 26, 37, 39, 44], bonus: 27 },
  { round: 1107, date: '2024-02-17', numbers: [6, 14, 30, 31, 40, 41], bonus: 29 },
  { round: 1106, date: '2024-02-10', numbers: [1, 3, 4, 29, 42, 45], bonus: 36 },
  { round: 1105, date: '2024-02-03', numbers: [6, 16, 34, 37, 39, 40], bonus: 11 },
  { round: 1104, date: '2024-01-27', numbers: [1, 7, 21, 30, 35, 38], bonus: 2 },
  { round: 1103, date: '2024-01-20', numbers: [10, 12, 29, 31, 40, 44], bonus: 2 },
  { round: 1102, date: '2024-01-13', numbers: [13, 14, 22, 26, 37, 38], bonus: 20 },
  { round: 1101, date: '2024-01-06', numbers: [6, 7, 13, 28, 36, 42], bonus: 41 },
  { round: 1100, date: '2023-12-30', numbers: [17, 26, 29, 30, 31, 43], bonus: 12 },
  { round: 1099, date: '2023-12-23', numbers: [3, 20, 28, 38, 40, 43], bonus: 4 },
  { round: 1098, date: '2023-12-16', numbers: [12, 16, 21, 24, 41, 43], bonus: 15 },
  { round: 1097, date: '2023-12-09', numbers: [14, 33, 34, 35, 37, 40], bonus: 4 },
  { round: 1096, date: '2023-12-02', numbers: [1, 12, 16, 19, 23, 43], bonus: 34 }
];

// 1~45번 공의 공인 누적 출현 빈도수 (약 1,140회 기준)
const CUMULATIVE_BALL_STATS = {
  1: 188, 2: 173, 3: 182, 4: 179, 5: 165, 6: 180, 7: 185, 8: 169, 9: 147, 10: 178,
  11: 179, 12: 191, 13: 187, 14: 184, 15: 176, 16: 174, 17: 183, 18: 172, 19: 170, 20: 186,
  21: 177, 22: 151, 23: 163, 24: 180, 25: 160, 26: 182, 27: 193, 28: 168, 29: 159, 30: 169,
  31: 177, 32: 164, 33: 192, 34: 195, 35: 173, 36: 171, 37: 181, 38: 181, 39: 178, 40: 184,
  41: 158, 42: 167, 43: 190, 44: 173, 45: 181
};

// 로또 공 색상 규정 헬퍼
const getBallColorConfig = (num) => {
  if (num <= 10) {
    return {
      bg: 'bg-gradient-to-br from-amber-300 via-amber-500 to-amber-600',
      text: 'text-slate-950 font-black',
      border: 'border-amber-300/60 shadow-amber-500/25',
      name: '1~10 (노랑)'
    };
  } else if (num <= 20) {
    return {
      bg: 'bg-gradient-to-br from-blue-400 via-blue-600 to-blue-700',
      text: 'text-white font-black',
      border: 'border-blue-300/60 shadow-blue-500/25',
      name: '11~20 (파랑)'
    };
  } else if (num <= 30) {
    return {
      bg: 'bg-gradient-to-br from-rose-400 via-rose-600 to-rose-700',
      text: 'text-white font-black',
      border: 'border-rose-300/60 shadow-rose-500/25',
      name: '21~30 (빨강)'
    };
  } else if (num <= 40) {
    return {
      bg: 'bg-gradient-to-br from-slate-400 via-slate-600 to-slate-700',
      text: 'text-white font-black',
      border: 'border-slate-300/60 shadow-slate-500/25',
      name: '31~40 (회색)'
    };
  } else {
    return {
      bg: 'bg-gradient-to-br from-emerald-400 via-emerald-600 to-emerald-700',
      text: 'text-white font-black',
      border: 'border-emerald-300/60 shadow-emerald-500/25',
      name: '41~45 (초록)'
    };
  }
};

const LottoBall = ({ number, size = 'md', isBonus = false, pulse = false }) => {
  const config = getBallColorConfig(number);
  
  const sizeClasses = {
    sm: 'w-7 h-7 text-xs font-bold shadow-sm',
    md: 'w-9 h-9 text-sm font-extrabold shadow-md',
    lg: 'w-11 h-11 text-base font-black shadow-lg',
    xl: 'w-14 h-14 text-xl font-black shadow-xl'
  }[size] || 'w-9 h-9 text-sm font-extrabold';

  return (
    <div className="relative inline-flex items-center justify-center select-none group">
      <div
        className={`rounded-full flex items-center justify-center border ${config.bg} ${config.text} ${config.border} ${sizeClasses} relative overflow-hidden transition-transform duration-200 transform group-hover:scale-105 ${pulse ? 'animate-pulse' : ''}`}
        style={{
          boxShadow: 'inset -2px -2px 6px rgba(0,0,0,0.4), inset 2px 2px 5px rgba(255,255,255,0.6), 0 4px 10px rgba(0,0,0,0.3)'
        }}
      >
        {/* 볼 표면 광택 효과 */}
        <div className="absolute top-1 left-1.5 w-1/3 h-1/4 bg-white/40 rounded-full blur-[0.8px] pointer-events-none" />
        <span className="relative z-10 drop-shadow-sm tracking-tighter">{number}</span>
      </div>
      {isBonus && (
        <span className="absolute -top-1.5 -right-1.5 bg-amber-400 text-slate-950 text-[9px] font-black px-1 rounded-full shadow border border-amber-200">
          +B
        </span>
      )}
    </div>
  );
};

const calculateLottoAnalysis = (numbers) => {
  if (!numbers || numbers.length !== 6) return null;
  const sorted = [...numbers].sort((a, b) => a - b);
  
  // 1. 총합(Sum) 계산
  const sum = sorted.reduce((acc, curr) => acc + curr, 0);
  // 황금 표준 120 ~ 160 구간 (전체 당첨의 약 72% 밀집)
  let sumScore = 0;
  let sumStatus = '보통';
  if (sum >= 120 && sum <= 160) {
    sumScore = 30;
    sumStatus = '최적 (황금구간 120~160)';
  } else if ((sum >= 100 && sum < 120) || (sum > 160 && sum <= 180)) {
    sumScore = 20;
    sumStatus = '양호 (통계 적정선)';
  } else {
    sumScore = 8;
    sumStatus = '극단치 (과도하게 낮거나 높음)';
  }

  // 2. 홀짝 비율 (Odd:Even)
  const oddCount = sorted.filter(n => n % 2 !== 0).length;
  const evenCount = 6 - oddCount;
  let oddEvenScore = 0;
  let oddEvenText = `${oddCount}:${evenCount}`;
  if (oddCount === 3 && evenCount === 3) {
    oddEvenScore = 25; // 3:3이 가장 이상적 (약 33%)
  } else if ((oddCount === 2 && evenCount === 4) || (oddCount === 4 && evenCount === 2)) {
    oddEvenScore = 22; // 2:4 / 4:2 (약 48%)
  } else if ((oddCount === 1 && evenCount === 5) || (oddCount === 5 && evenCount === 1)) {
    oddEvenScore = 10;
  } else {
    oddEvenScore = 2; // 올 홀수 or 올 짝수 (출현률 1.2% 미만)
  }

  // 3. 고저 비율 (Low:High / 저: 1~22, 고: 23~45)
  const lowCount = sorted.filter(n => n <= 22).length;
  const highCount = 6 - lowCount;
  let lowHighScore = 0;
  if (lowCount === 3 && highCount === 3) {
    lowHighScore = 20;
  } else if ((lowCount === 2 && highCount === 4) || (lowCount === 4 && highCount === 2)) {
    lowHighScore = 17;
  } else if ((lowCount === 1 && highCount === 5) || (lowCount === 5 && highCount === 1)) {
    lowHighScore = 8;
  } else {
    lowHighScore = 3;
  }

  // 4. 연속 번호(연번) 판별 (예: 14, 15)
  let consecutivePairs = 0;
  let consecutiveSets = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    if (sorted[i + 1] - sorted[i] === 1) {
      consecutivePairs++;
      consecutiveSets.push(`${sorted[i]}-${sorted[i + 1]}`);
    }
  }
  let consecutiveScore = 0;
  if (consecutivePairs === 1) {
    consecutiveScore = 15; // 1쌍 있는 패턴이 역사상 가장 빈번 (약 53%)
  } else if (consecutivePairs === 0) {
    consecutiveScore = 13; // 연번 없음 (약 39%)
  } else if (consecutivePairs === 2) {
    consecutiveScore = 8;
  } else {
    consecutiveScore = 3; // 3연번 이상 비정상 패턴
  }

  // 5. 끝수(끝자리) 다양성 분석
  const lastDigits = sorted.map(n => n % 10);
  const uniqueLastDigits = new Set(lastDigits).size;
  let lastDigitScore = 0;
  if (uniqueLastDigits >= 5) {
    lastDigitScore = 10; // 골고루 분포
  } else if (uniqueLastDigits === 4) {
    lastDigitScore = 7;
  } else {
    lastDigitScore = 3; // 동일 끝수 3개 이상 몰림
  }

  // 총점 계산 (100점 만점)
  const totalScore = Math.min(100, sumScore + oddEvenScore + lowHighScore + consecutiveScore + lastDigitScore);

  let grade = 'D';
  let gradeColor = 'text-rose-400 border-rose-500/50 bg-rose-500/10';
  let gradeDesc = '통계적 표준에서 크게 벗어난 희귀 조합입니다.';

  if (totalScore >= 90) {
    grade = 'S';
    gradeColor = 'text-emerald-400 border-emerald-500/50 bg-emerald-500/10';
    gradeDesc = '역대 당첨 번호의 황금 통계 구간에 완벽히 부합하는 최적 밸런스입니다.';
  } else if (totalScore >= 80) {
    grade = 'A';
    gradeColor = 'text-blue-400 border-blue-500/50 bg-blue-500/10';
    gradeDesc = '균형 잡힌 우수한 통계 비율을 갖춘 안정적 번호 조합입니다.';
  } else if (totalScore >= 70) {
    grade = 'B';
    gradeColor = 'text-amber-400 border-amber-500/50 bg-amber-500/10';
    gradeDesc = '일부 편향이 있으나 무난하게 채택 가능한 일반적 조합입니다.';
  } else if (totalScore >= 60) {
    grade = 'C';
    gradeColor = 'text-orange-400 border-orange-500/50 bg-orange-500/10';
    gradeDesc = '홀짝, 총합 등 특정 지표에 편중이 발생한 조합입니다.';
  }

  // 번호대별 분포
  const sections = {
    '1~10': sorted.filter(n => n <= 10).length,
    '11~20': sorted.filter(n => n > 10 && n <= 20).length,
    '21~30': sorted.filter(n => n > 20 && n <= 30).length,
    '31~40': sorted.filter(n => n > 30 && n <= 40).length,
    '41~45': sorted.filter(n => n > 40).length,
  };

  return {
    sorted,
    sum,
    sumStatus,
    sumScore,
    oddCount,
    evenCount,
    oddEvenText,
    oddEvenScore,
    lowCount,
    highCount,
    lowHighScore,
    consecutivePairs,
    consecutiveSets,
    consecutiveScore,
    uniqueLastDigits,
    lastDigitScore,
    totalScore,
    grade,
    gradeColor,
    gradeDesc,
    sections
  };
};

const matchAgainstHistory = (selectedNumbers, historyList) => {
  if (!selectedNumbers || selectedNumbers.length !== 6) return null;
  const userSet = new Set(selectedNumbers);

  const matchResults = {
    firstRank: [],  // 6개 일치
    secondRank: [], // 5개 + 보너스 일치
    thirdRank: [],  // 5개 일치
    fourthRank: [], // 4개 일치
    fifthRank: [],  // 3개 일치
    totalMatchedRounds: 0,
    bestRank: '당첨 이력 없음',
    detailList: []
  };

  historyList.forEach(hist => {
    let matchCount = 0;
    hist.numbers.forEach(num => {
      if (userSet.has(num)) matchCount++;
    });

    const bonusMatched = userSet.has(hist.bonus);
    let rank = null;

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
        rank
      });
    }
  });

  if (matchResults.firstRank.length > 0) matchResults.bestRank = '1등 달성 경험!';
  else if (matchResults.secondRank.length > 0) matchResults.bestRank = '2등 달성 경험!';
  else if (matchResults.thirdRank.length > 0) matchResults.bestRank = '3등 당첨 경험';
  else if (matchResults.fourthRank.length > 0) matchResults.bestRank = '4등 당첨 경험';
  else if (matchResults.fifthRank.length > 0) matchResults.bestRank = '5등 당첨 경험';

  return matchResults;
};

const generateLottoSet = (algorithmType, customHistory = LOTTO_HISTORY_DATA) => {
  // 최근 10회차 출현 번호 빈도수 조사 (Hot/Cold 산출)
  const recentCounts = {};
  for (let i = 1; i <= 45; i++) recentCounts[i] = 0;
  
  const recentRounds = customHistory.slice(0, 15);
  recentRounds.forEach(r => {
    r.numbers.forEach(n => recentCounts[n]++);
  });

  // 1~45 번호 배열
  const allBalls = Array.from({ length: 45 }, (_, i) => i + 1);

  // 알고리즘 분기
  if (algorithmType === 'balanced') {
    // 황금 비율 엄격 필터링 루프
    let attempts = 0;
    while (attempts < 500) {
      attempts++;
      const shuffled = [...allBalls].sort(() => Math.random() - 0.5);
      const pick = shuffled.slice(0, 6).sort((a, b) => a - b);
      const sum = pick.reduce((a, b) => a + b, 0);
      const odds = pick.filter(n => n % 2 !== 0).length;

      // 연속 번호 확인
      let conPairs = 0;
      for (let i = 0; i < 5; i++) {
        if (pick[i + 1] - pick[i] === 1) conPairs++;
      }

      if (sum >= 120 && sum <= 165 && (odds === 3 || odds === 2 || odds === 4) && conPairs <= 1) {
        return pick;
      }
    }
  } else if (algorithmType === 'hot') {
    // 핫 넘버 가중치 추첨: 역대 누적 + 최근 출현 가중치
    const weights = allBalls.map(n => {
      const base = CUMULATIVE_BALL_STATS[n] || 170;
      const recentBoost = (recentCounts[n] || 0) * 15;
      return { num: n, weight: base + recentBoost };
    });

    const picked = new Set<number>();
    while (picked.size < 6) {
      const totalWeight = weights.filter(w => !picked.has(w.num)).reduce((acc, w) => acc + w.weight, 0);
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
    // 콜드 넘버(미출현 회귀): 최근에 적게 나왔거나 역대 최저 출현 번호에 높은 가중치
    const weights = allBalls.map(n => {
      const baseReverse = 220 - (CUMULATIVE_BALL_STATS[n] || 170);
      const recentReverse = 6 - (recentCounts[n] || 0);
      return { num: n, weight: Math.max(10, baseReverse + recentReverse * 20) };
    });

    const picked = new Set<number>();
    while (picked.size < 6) {
      const totalWeight = weights.filter(w => !picked.has(w.num)).reduce((acc, w) => acc + w.weight, 0);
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
    // AI 스마트 종합: 핫 넘버 3개 + 콜드 넘버 2개 + 밸런스 1개 조합
    const sortedByRecent = [...allBalls].sort((a, b) => recentCounts[b] - recentCounts[a]);
    const hotPool = sortedByRecent.slice(0, 18);
    const coldPool = sortedByRecent.slice(27, 45);
    
    let attempts = 0;
    while (attempts < 200) {
      attempts++;
      const pick = new Set<number>();
      
      // 핫 3개
      const shuffledHot = [...hotPool].sort(() => Math.random() - 0.5);
      shuffledHot.slice(0, 3).forEach(n => pick.add(n));

      // 콜드 2개
      const shuffledCold = [...coldPool].sort(() => Math.random() - 0.5);
      shuffledCold.slice(0, 2).forEach(n => pick.add(n));

      // 나머지 1개는 전체에서 랜덤 충원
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

  // 폴백 기본 생성
  return [...allBalls].sort(() => Math.random() - 0.5).slice(0, 6).sort((a, b) => a - b);
};

export default function App() {
  // 탭 제어: 'manual' (내 번호 정밀 분석기), 'recommend' (확률 추천기), 'history' (역대 히스토리), 'stats' (번호별 통계)
  const [activeTab, setActiveTab] = useState('manual');

  // 0. 동행복권 실시간 회차 데이터 및 동기화 상태 (로컬 스토리지 캐시 우선 로드)
  const [historyData, setHistoryData] = useState<LottoHistoryItem[]>(() => {
    try {
      const cached = localStorage.getItem('lotto_history_cache');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.error('캐시 로드 실패:', e);
    }
    return LOTTO_HISTORY_DATA;
  });

  const [isSyncing, setIsSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState({ current: 0, total: 0 });
  const [syncStatus, setSyncStatus] = useState('');

  // 1. 오늘 날짜 기준 최신 회차 자동 계산
  const latestCalculatedRound = useMemo(() => calculateLatestRound(), []);

  // 1. 내 번호 분석기 상태
  const [selectedNumbers, setSelectedNumbers] = useState([7, 12, 19, 28, 34, 41]);
  const [copiedToast, setCopiedToast] = useState('');

  // 2. AI 추천기 상태
  const [recommendAlgorithm, setRecommendAlgorithm] = useState('balanced');
  const [gameCount, setGameCount] = useState(5);
  const [generatedGames, setGeneratedGames] = useState<number[][]>([]);
  const [isGenerating, setIsGenerating] = useState(false);

  // 3. 히스토리 필터 상태
  const [searchRound, setSearchRound] = useState('');
  const [filterBall, setFilterBall] = useState<number | null>(null);

  // 복사 안내 토스트 타이머
  const showToast = (msg: string) => {
    setCopiedToast(msg);
    setTimeout(() => setCopiedToast(''), 2500);
  };

  // 3. 동행복권 최신 회차 데이터 자동 동기화 함수
  const syncLatestLottoData = async (currentList: LottoHistoryItem[], force = false) => {
    const calculatedTarget = calculateLatestRound();
    const currentMax = currentList.length > 0 
      ? Math.max(...currentList.map(item => item.round))
      : 1140;

    if (calculatedTarget <= currentMax && !force) {
      setSyncStatus(`최신 ${currentMax}회차 데이터가 최신 상태입니다.`);
      return;
    }

    setIsSyncing(true);
    setSyncStatus(`동행복권 최신 회차(${currentMax + 1}회 ~ ${calculatedTarget}회) 자동 동기화 중...`);

    const missingRounds: number[] = [];
    for (let r = currentMax + 1; r <= calculatedTarget; r++) {
      missingRounds.push(r);
    }

    // 서버 부하 분산 및 원활한 응답을 위해 최대 최근 100개 회차 수집
    const targetRounds = missingRounds.length > 100 
      ? missingRounds.slice(missingRounds.length - 100)
      : missingRounds;

    setSyncProgress({ current: 0, total: targetRounds.length });

    const newFetched: LottoHistoryItem[] = [];
    const BATCH_SIZE = 8;

    for (let i = 0; i < targetRounds.length; i += BATCH_SIZE) {
      const chunk = targetRounds.slice(i, i + BATCH_SIZE);
      const results = await Promise.all(chunk.map(r => fetchLottoRoundData(r)));
      results.forEach(res => {
        if (res) newFetched.push(res);
      });
      setSyncProgress({ 
        current: Math.min(i + BATCH_SIZE, targetRounds.length), 
        total: targetRounds.length 
      });
    }

    if (newFetched.length > 0) {
      setHistoryData(prev => {
        const roundMap = new Map<number, LottoHistoryItem>();
        prev.forEach(item => roundMap.set(item.round, item));
        newFetched.forEach(item => roundMap.set(item.round, item));
        const merged = Array.from(roundMap.values()).sort((a, b) => b.round - a.round);
        try {
          localStorage.setItem('lotto_history_cache', JSON.stringify(merged));
        } catch (e) {
          console.error('캐시 저장 실패:', e);
        }
        return merged;
      });

      const maxUpdated = Math.max(...newFetched.map(f => f.round));
      setSyncStatus(`최신 ${maxUpdated}회차까지 동기화 완료 (${newFetched.length}개 회차 신규 반영)`);
      showToast(`동행복권 최신 ${maxUpdated}회차 데이터가 자동 반영되었습니다!`);
    } else {
      setSyncStatus(`동행복권 최신 ${currentMax}회차 (새 회차 집계 대기 중)`);
    }

    setIsSyncing(false);
  };

  // 앱이 켜질 때 최신 회차 번호들을 자동으로 가져와 업데이트 (요구사항 3)
  useEffect(() => {
    syncLatestLottoData(historyData);
  }, []);

  // 번호 토글 (내 분석기)
  const toggleNumber = (num: number) => {
    if (selectedNumbers.includes(num)) {
      setSelectedNumbers(selectedNumbers.filter(n => n !== num));
    } else {
      if (selectedNumbers.length >= 6) {
        showToast('로또 번호는 최대 6개까지 선택 가능합니다.');
        return;
      }
      setSelectedNumbers([...selectedNumbers, num].sort((a, b) => a - b));
    }
  };

  // 자동 채우기
  const autoFillRemaining = () => {
    const needed = 6 - selectedNumbers.length;
    if (needed <= 0) return;
    const available = Array.from({ length: 45 }, (_, i) => i + 1).filter(n => !selectedNumbers.includes(n));
    const randomPick = available.sort(() => Math.random() - 0.5).slice(0, needed);
    setSelectedNumbers([...selectedNumbers, ...randomPick].sort((a, b) => a - b));
  };

  // 완전 랜덤 6개 생성
  const randomizeAll = () => {
    const all = Array.from({ length: 45 }, (_, i) => i + 1);
    const randomPick = all.sort(() => Math.random() - 0.5).slice(0, 6).sort((a, b) => a - b);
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
    }, 400);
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
  const analysisReport = useMemo(() => {
    return calculateLottoAnalysis(selectedNumbers);
  }, [selectedNumbers]);

  // 역대 회차 매칭 결과 실시간 산출 (최신 회차 포함)
  const historyMatchReport = useMemo(() => {
    return matchAgainstHistory(selectedNumbers, historyData);
  }, [selectedNumbers, historyData]);

  // 클립보드 복사
  const copyToClipboard = (numbers: number[], label = '번호') => {
    const text = numbers.join(', ');
    navigator.clipboard.writeText(text);
    showToast(`[${label}] 클립보드에 복사되었습니다: ${text}`);
  };

  // 추천 번호를 내 분석기로 가져오기
  const loadIntoAnalyzer = (numbers: number[]) => {
    setSelectedNumbers([...numbers]);
    setActiveTab('manual');
    showToast('선택한 번호가 [내 번호 분석기]에 로드되었습니다.');
  };

  // 챗봇 전달용 역대 당첨 번호 데이터 변환 (LottoDrawRecord 형식 매핑)
  const chatbotHistoryData = useMemo<LottoDrawRecord[]>(
    () =>
      historyData.map(item => ({
        drwNo: item.round,
        drwNoDate: item.date,
        numbers: item.numbers,
        bonus: item.bonus
      })),
    [historyData]
  );

  // 챗봇에서 '내 분석기에 바로 꽂기' 클릭 시 6개 번호 세팅 및 분석 탭 전환
  const handleApplyChatbotNumbers = (numbers: number[]) => {
    setSelectedNumbers([...numbers].sort((a, b) => a - b));
    setActiveTab('manual');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast('럭키봇 추천 번호가 [내 번호 분석기]에 적용되었습니다.');
  };

  // 최신 동기화 회차들의 번호가 반영된 동적 누적 출현 통계
  const dynamicBallStats = useMemo(() => {
    const stats: Record<number, number> = { ...CUMULATIVE_BALL_STATS };
    historyData.forEach(item => {
      // 기본 1140회차 이후의 신규 회차들 누적 카운트
      if (item.round > 1140) {
        item.numbers.forEach(n => {
          stats[n] = (stats[n] || 0) + 1;
        });
      }
    });
    return stats;
  }, [historyData]);

  // 통계 탭용 Top / Bottom 출현 번호 계산
  const { top5Balls, bottom5Balls, colorGroupStats } = useMemo(() => {
    const entries = Object.entries(dynamicBallStats).map(([k, v]) => ({
      num: parseInt(k, 10),
      count: v
    }));
    
    // 정렬
    const sortedDesc = [...entries].sort((a, b) => b.count - a.count);
    const top5 = sortedDesc.slice(0, 5);
    const bottom5 = [...sortedDesc].reverse().slice(0, 5);

    // 색상대별 누적 합계
    const groupSums = {
      yellow: 0,
      blue: 0,
      red: 0,
      gray: 0,
      green: 0,
      total: 0
    };

    entries.forEach(e => {
      groupSums.total += e.count;
      if (e.num <= 10) groupSums.yellow += e.count;
      else if (e.num <= 20) groupSums.blue += e.count;
      else if (e.num <= 30) groupSums.red += e.count;
      else if (e.num <= 40) groupSums.gray += e.count;
      else groupSums.green += e.count;
    });

    return {
      top5Balls: top5,
      bottom5Balls: bottom5,
      colorGroupStats: groupSums
    };
  }, [dynamicBallStats]);

  // 필터링된 히스토리 (최신 동기화 회차 반영)
  const filteredHistory = useMemo(() => {
    return historyData.filter(item => {
      if (searchRound && !String(item.round).includes(searchRound.trim())) {
        return false;
      }
      if (filterBall !== null) {
        if (!item.numbers.includes(filterBall) && item.bonus !== filterBall) {
          return false;
        }
      }
      return true;
    });
  }, [historyData, searchRound, filterBall]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-amber-500/30">
      {/* 토스트 알림 */}
      {copiedToast && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-slate-800/95 text-amber-300 border border-amber-500/40 px-5 py-2.5 rounded-full shadow-2xl backdrop-blur-md text-sm font-semibold flex items-center gap-2 animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{copiedToast}</span>
        </div>
      )}

      {/* 최상단 법적/통계적 면책 고지 배너 */}
      <div className="bg-gradient-to-r from-amber-950/80 via-slate-900 to-amber-950/80 border-b border-amber-500/30 px-4 py-2">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 text-xs md:text-sm text-amber-200/90 font-medium">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              <strong>공식 유의사항:</strong> 로또 6/45는 매 회 독립적인 무작위 추첨(독립시행)입니다. 본 서비스의 통계 지표 및 확률 추천은 과거 데이터 패턴에 기반한 분석 참고용이며 실제 당첨을 보장하지 않습니다.
            </span>
          </div>
          <span className="hidden lg:inline-block text-[11px] text-amber-300/60 bg-amber-900/40 px-2 py-0.5 rounded border border-amber-600/30">
            건전한 복권 문화
          </span>
        </div>
      </div>

      {/* 메인 네비게이션 헤더 */}
      <header className="sticky top-0 z-40 bg-slate-900/80 backdrop-blur-md border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 via-rose-500 to-blue-500 p-0.5 flex items-center justify-center shadow-lg shadow-amber-500/20">
              <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                <Dices className="w-5 h-5 text-amber-400" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg md:text-xl font-black tracking-tight text-white">
                  LOTTO 6/45 <span className="bg-gradient-to-r from-amber-400 to-rose-400 bg-clip-text text-transparent">ENGINE</span>
                </h1>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-rose-500/20 text-rose-300 border border-rose-500/30 px-1.5 py-0.5 rounded">
                  Pro AI
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">정밀 통계 분석 & 과거 패턴 기반 시뮬레이터</p>
            </div>
          </div>

          {/* 동행복권 실시간 회차 자동 연동 상태 배지 */}
          <div className="hidden lg:flex items-center gap-2.5 bg-slate-950/70 border border-slate-800/80 rounded-xl px-3 py-1.5 text-xs shadow-inner">
            {isSyncing ? (
              <div className="flex items-center gap-2 text-amber-300">
                <Loader2 className="w-3.5 h-3.5 text-amber-400 animate-spin" />
                <span className="font-semibold">동행복권 API 최신 회차 동기화 중 ({syncProgress.current}/{syncProgress.total})</span>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span className="text-slate-300">
                  최신 <strong className="text-emerald-400 font-bold">{historyData[0]?.round || 1140}회</strong> 자동 연동
                </span>
                <button
                  onClick={() => syncLatestLottoData(historyData, true)}
                  disabled={isSyncing}
                  title="최신 회차 즉시 새로고침"
                  className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors ml-0.5"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>

          {/* 탭 버튼 그룹 */}
          <nav className="flex items-center gap-1 sm:gap-2 bg-slate-950/60 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setActiveTab('manual')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs md:text-sm font-bold transition-all ${
                activeTab === 'manual'
                  ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 shadow-md shadow-amber-500/20'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>내 번호 분석</span>
            </button>
            <button
              onClick={() => setActiveTab('recommend')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs md:text-sm font-bold transition-all ${
                activeTab === 'recommend'
                  ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-md shadow-blue-500/20'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI 추천기</span>
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs md:text-sm font-bold transition-all ${
                activeTab === 'history'
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/20'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">역대 회차</span>
              <span className="sm:hidden">히스토리</span>
            </button>
            <button
              onClick={() => setActiveTab('stats')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs md:text-sm font-bold transition-all ${
                activeTab === 'stats'
                  ? 'bg-gradient-to-r from-purple-500 to-pink-600 text-white shadow-md shadow-purple-500/20'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">1~45 통계</span>
              <span className="sm:hidden">통계</span>
            </button>
          </nav>
        </div>
      </header>

      {/* 메인 콘텐츠 영역 */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
        
        {/* ========================================================
            TAB 1: 내 번호 정밀 분석기 (마킹 & 실시간 분석 대시보드)
           ======================================================== */}
        {activeTab === 'manual' && (
          <div className="space-y-6">
            {/* 상단 선택 현황 및 제어 바 */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl backdrop-blur-md">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded-md border border-amber-400/20">
                      수동 번호 마킹
                    </span>
                    <h2 className="text-xl font-bold text-white">내 로또 6개 번호 정밀 진단</h2>
                  </div>
                  <p className="text-xs md:text-sm text-slate-400 mt-1">
                    아래 마킹 용지에서 6개 번호를 선택하면 역대 통계 데이터와 즉시 대조 분석합니다.
                  </p>
                </div>

                {/* 제어 액션 버튼들 */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={autoFillRemaining}
                    disabled={selectedNumbers.length === 6}
                    className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-medium rounded-xl border border-slate-700 transition"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                    <span>반자동 채우기 ({6 - selectedNumbers.length}개)</span>
                  </button>
                  <button
                    onClick={randomizeAll}
                    className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-medium rounded-xl border border-slate-700 transition"
                  >
                    <Shuffle className="w-3.5 h-3.5 text-amber-400" />
                    <span>전체 랜덤 생성</span>
                  </button>
                  <button
                    onClick={resetSelection}
                    className="flex items-center gap-1.5 px-3 py-2 bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 text-xs font-medium rounded-xl border border-rose-800/40 transition"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>초기화</span>
                  </button>
                  {selectedNumbers.length === 6 && (
                    <button
                      onClick={() => copyToClipboard(selectedNumbers, '선택 번호')}
                      className="flex items-center gap-1.5 px-3 py-2 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-semibold rounded-xl border border-amber-500/40 transition"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>복사</span>
                    </button>
                  )}
                </div>
              </div>

              {/* 현재 선택된 볼 프리뷰 */}
              <div className="mt-5 pt-4 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold text-slate-400">선택 번호 ({selectedNumbers.length}/6):</span>
                  <div className="flex items-center gap-2 min-h-[44px]">
                    {selectedNumbers.length === 0 ? (
                      <span className="text-xs text-slate-500 italic">아래 번호판에서 번호를 클릭해주세요.</span>
                    ) : (
                      selectedNumbers.map(n => (
                        <div key={n} onClick={() => toggleNumber(n)} className="cursor-pointer" title="클릭하여 번호 해제">
                          <LottoBall number={n} size="md" />
                        </div>
                      ))
                    )}
                    {Array.from({ length: 6 - selectedNumbers.length }).map((_, idx) => (
                      <div
                        key={`empty-${idx}`}
                        className="w-9 h-9 rounded-full border-2 border-dashed border-slate-700 flex items-center justify-center text-xs text-slate-600 font-bold"
                      >
                        ?
                      </div>
                    ))}
                  </div>
                </div>

                {/* 6개 미선택 시 알림 */}
                {selectedNumbers.length < 6 && (
                  <div className="text-xs text-amber-400/90 bg-amber-500/10 px-3 py-1.5 rounded-lg border border-amber-500/20 flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5 shrink-0" />
                    <span>정밀 분석 리포트를 보려면 6개 번호를 모두 선택하세요.</span>
                  </div>
                )}
              </div>
            </div>

            {/* 메인 2단 구성: [좌: 로또 용지 마킹판] & [우: 종합 분석 리포트 & 역대 매칭] */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* 왼쪽: 로또 용지 마킹 그리드 (1~45) */}
              <div className="lg:col-span-5 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                    <Layers className="w-4 h-4 text-amber-400" />
                    로또 마킹용지 (1~45)
                  </h3>
                  <div className="text-[11px] text-slate-400">
                    클릭하여 선택/취소
                  </div>
                </div>

                {/* 로또 볼 색상 범례 */}
                <div className="grid grid-cols-5 gap-1 text-[10px] text-center mb-4 p-2 bg-slate-950/70 rounded-xl border border-slate-800/80">
                  <div className="text-amber-400 font-medium">1~10 (노랑)</div>
                  <div className="text-blue-400 font-medium">11~20 (파랑)</div>
                  <div className="text-rose-400 font-medium">21~30 (빨강)</div>
                  <div className="text-slate-300 font-medium">31~40 (회색)</div>
                  <div className="text-emerald-400 font-medium">41~45 (초록)</div>
                </div>

                {/* 7열 그리드 마킹 버튼들 */}
                <div className="grid grid-cols-7 gap-2">
                  {Array.from({ length: 45 }, (_, i) => i + 1).map(num => {
                    const isSelected = selectedNumbers.includes(num);
                    const config = getBallColorConfig(num);

                    return (
                      <button
                        key={num}
                        onClick={() => toggleNumber(num)}
                        className={`h-11 rounded-xl text-sm font-black transition-all duration-150 relative flex items-center justify-center ${
                          isSelected
                            ? `${config.bg} ${config.text} scale-95 shadow-md ring-2 ring-white/60`
                            : 'bg-slate-800/70 text-slate-300 hover:bg-slate-750 hover:text-white border border-slate-750'
                        }`}
                      >
                        {num}
                        {isSelected && (
                          <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-slate-950 rounded-full flex items-center justify-center border border-white/50">
                            <Check className="w-2.5 h-2.5 text-amber-400" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 p-3 bg-slate-950/50 rounded-xl border border-slate-800/60 text-xs text-slate-400 space-y-1">
                  <p className="flex items-center gap-1.5 font-medium text-slate-300">
                    <TrendingUp className="w-3.5 h-3.5 text-blue-400" />
                    <strong>마킹 팁:</strong>
                  </p>
                  <p>한 번호대에 4개 이상 과도하게 밀집되면 통계상 1등 출현 확률이 2% 미만으로 크게 낮아집니다.</p>
                </div>
              </div>

              {/* 오른쪽: 정밀 분석 리포트 */}
              <div className="lg:col-span-7 space-y-5">
                {analysisReport ? (
                  <>
                    {/* 종합 스코어 카드 */}
                    <div className="bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-5 shadow-xl relative overflow-hidden">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                            통계 종합 적합도 평가
                          </div>
                          <div className="flex items-baseline gap-3 mt-1">
                            <span className="text-4xl font-black text-white tracking-tight">
                              {analysisReport.totalScore}
                            </span>
                            <span className="text-sm font-semibold text-slate-400">/ 100점</span>
                            
                            {/* 등급 뱃지 */}
                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-black border ${analysisReport.gradeColor}`}>
                              등급 {analysisReport.grade}
                            </span>
                          </div>
                          <p className="text-xs text-slate-300 mt-2 font-medium">
                            {analysisReport.gradeDesc}
                          </p>
                        </div>

                        {/* 게이지 바 비주얼 */}
                        <div className="w-full sm:w-44 bg-slate-800/90 rounded-full h-3 p-0.5 border border-slate-700/80">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              analysisReport.totalScore >= 80 ? 'bg-gradient-to-r from-blue-500 to-emerald-400' :
                              analysisReport.totalScore >= 70 ? 'bg-gradient-to-r from-amber-500 to-yellow-400' :
                              'bg-gradient-to-r from-rose-500 to-orange-400'
                            }`}
                            style={{ width: `${analysisReport.totalScore}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* 4대 핵심 세부 지표 그리드 */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      
                      {/* 지표 1: 번호 총합 */}
                      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
                        <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                          <span className="font-semibold">번호 총합 (Sum)</span>
                          <span className="text-amber-400 font-bold">{analysisReport.sumScore} / 30점</span>
                        </div>
                        <div className="text-2xl font-black text-white">
                          {analysisReport.sum}
                        </div>
                        <div className="text-xs text-slate-400 mt-1">
                          상태: <strong className="text-slate-200">{analysisReport.sumStatus}</strong>
                        </div>
                        <div className="mt-2 w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                          <div
                            className="bg-amber-400 h-full rounded-full"
                            style={{ width: `${Math.min(100, (analysisReport.sum / 255) * 100)}%` }}
                          />
                        </div>
                        <span className="text-[10px] text-slate-500 mt-1 block">역대 최빈 표준구간: 120 ~ 160</span>
                      </div>

                      {/* 지표 2: 홀짝 비율 */}
                      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
                        <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                          <span className="font-semibold">홀짝 비율 (Odd : Even)</span>
                          <span className="text-blue-400 font-bold">{analysisReport.oddEvenScore} / 25점</span>
                        </div>
                        <div className="text-2xl font-black text-white">
                          {analysisReport.oddCount} <span className="text-slate-500 text-lg font-normal">:</span> {analysisReport.evenCount}
                        </div>
                        <div className="text-xs text-slate-400 mt-1">
                          홀수 {analysisReport.oddCount}개 / 짝수 {analysisReport.evenCount}개
                        </div>
                        <div className="flex gap-1 mt-2">
                          {Array.from({ length: 6 }).map((_, i) => (
                            <div
                              key={i}
                              className={`h-2 flex-1 rounded-sm ${
                                i < analysisReport.oddCount ? 'bg-blue-500' : 'bg-rose-500'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-[10px] text-slate-500 mt-1 block">황금 최빈 비율: 3:3 (33%) 및 2:4/4:2 (48%)</span>
                      </div>

                      {/* 지표 3: 고저 비율 */}
                      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
                        <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                          <span className="font-semibold">고저 비율 (1~22 : 23~45)</span>
                          <span className="text-emerald-400 font-bold">{analysisReport.lowHighScore} / 20점</span>
                        </div>
                        <div className="text-2xl font-black text-white">
                          {analysisReport.lowCount} <span className="text-slate-500 text-lg font-normal">:</span> {analysisReport.highCount}
                        </div>
                        <div className="text-xs text-slate-400 mt-1">
                          저번호(1~22) {analysisReport.lowCount}개 / 고번호(23~45) {analysisReport.highCount}개
                        </div>
                        <div className="flex gap-1 mt-2">
                          {Array.from({ length: 6 }).map((_, i) => (
                            <div
                              key={i}
                              className={`h-2 flex-1 rounded-sm ${
                                i < analysisReport.lowCount ? 'bg-emerald-500' : 'bg-purple-500'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-[10px] text-slate-500 mt-1 block">저번호와 고번호가 고르게 분포할수록 유리</span>
                      </div>

                      {/* 지표 4: 연속 번호 & 끝수 */}
                      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4">
                        <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                          <span className="font-semibold">연속번호(연번) & 끝수</span>
                          <span className="text-rose-400 font-bold">{analysisReport.consecutiveScore + analysisReport.lastDigitScore} / 25점</span>
                        </div>
                        <div className="text-sm font-bold text-white flex items-center gap-2 mt-1">
                          <span>연번: {analysisReport.consecutivePairs}쌍</span>
                          {analysisReport.consecutiveSets.length > 0 && (
                            <span className="text-xs font-semibold text-rose-300 bg-rose-500/20 px-1.5 py-0.5 rounded">
                              ({analysisReport.consecutiveSets.join(', ')})
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-400 mt-1">
                          끝자리 고유 개수: <strong className="text-slate-200">{analysisReport.uniqueLastDigits}개</strong> (5~6개 권장)
                        </div>
                        <span className="text-[10px] text-slate-500 mt-3 block">역대 당첨의 53%는 연번이 딱 1쌍 포함됨</span>
                      </div>
                    </div>

                    {/* 역대 당첨 이력 전수 시뮬레이션 매칭 결과 */}
                    {historyMatchReport && (
                      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <Trophy className="w-4 h-4 text-amber-400" />
                            <h4 className="text-sm font-bold text-white">역대 회차 시뮬레이션 대조 결과</h4>
                          </div>
                          <span className="text-xs font-semibold text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                            최고 기록: {historyMatchReport.bestRank}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center my-3">
                          <div className="bg-slate-950/60 p-2 rounded-xl border border-slate-800">
                            <div className="text-[11px] text-slate-400 font-semibold">1등 (6개 일치)</div>
                            <div className={`text-lg font-black ${historyMatchReport.firstRank.length > 0 ? 'text-amber-400' : 'text-slate-500'}`}>
                              {historyMatchReport.firstRank.length}회
                            </div>
                          </div>
                          <div className="bg-slate-950/60 p-2 rounded-xl border border-slate-800">
                            <div className="text-[11px] text-slate-400 font-semibold">2등 (5개+B)</div>
                            <div className={`text-lg font-black ${historyMatchReport.secondRank.length > 0 ? 'text-blue-400' : 'text-slate-500'}`}>
                              {historyMatchReport.secondRank.length}회
                            </div>
                          </div>
                          <div className="bg-slate-950/60 p-2 rounded-xl border border-slate-800">
                            <div className="text-[11px] text-slate-400 font-semibold">3등 (5개)</div>
                            <div className={`text-lg font-black ${historyMatchReport.thirdRank.length > 0 ? 'text-emerald-400' : 'text-slate-500'}`}>
                              {historyMatchReport.thirdRank.length}회
                            </div>
                          </div>
                          <div className="bg-slate-950/60 p-2 rounded-xl border border-slate-800">
                            <div className="text-[11px] text-slate-400 font-semibold">4등 (4개)</div>
                            <div className={`text-lg font-black ${historyMatchReport.fourthRank.length > 0 ? 'text-indigo-400' : 'text-slate-500'}`}>
                              {historyMatchReport.fourthRank.length}회
                            </div>
                          </div>
                          <div className="col-span-2 sm:col-span-1 bg-slate-950/60 p-2 rounded-xl border border-slate-800">
                            <div className="text-[11px] text-slate-400 font-semibold">5등 (3개)</div>
                            <div className={`text-lg font-black ${historyMatchReport.fifthRank.length > 0 ? 'text-rose-400' : 'text-slate-500'}`}>
                              {historyMatchReport.fifthRank.length}회
                            </div>
                          </div>
                        </div>

                        {historyMatchReport.detailList.length > 0 ? (
                          <div className="mt-3 max-h-36 overflow-y-auto pr-1 space-y-1.5 text-xs">
                            {historyMatchReport.detailList.map((match, idx) => (
                              <div
                                key={idx}
                                className="flex items-center justify-between p-2 rounded-lg bg-slate-950/40 border border-slate-800/80"
                              >
                                <span className="font-semibold text-slate-300">
                                  제 {match.round}회 ({match.date})
                                </span>
                                <div className="flex items-center gap-2">
                                  <span className="text-slate-400">{match.matchCount}개 일치 {match.bonusMatched ? '+보너스' : ''}</span>
                                  <span className={`px-2 py-0.5 rounded font-black text-[11px] ${
                                    match.rank === 1 ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                                    match.rank === 2 ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' :
                                    match.rank === 3 ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                                    match.rank === 4 ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30' :
                                    'bg-slate-700 text-slate-300'
                                  }`}>
                                    {match.rank}등 당첨
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-xs text-slate-500 text-center py-2">
                            주요 45개 회차 중 5등(3개 번호 일치) 이상 기록이 없는 고유한 신규 번호대 조합입니다.
                          </div>
                        )}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-10 text-center flex flex-col items-center justify-center min-h-[300px]">
                    <div className="w-14 h-14 rounded-full bg-slate-800 flex items-center justify-center mb-3">
                      <Sliders className="w-6 h-6 text-slate-500" />
                    </div>
                    <h3 className="text-base font-bold text-slate-300">번호를 6개 선택해주세요</h3>
                    <p className="text-xs text-slate-500 max-w-sm mt-1">
                      좌측 로또 용지에서 번호를 직접 마킹하거나 [반자동 채우기] 또는 [전체 랜덤 생성]을 눌러보세요.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ========================================================
            TAB 2: 확률 기반 AI 번호 추천기
           ======================================================== */}
        {activeTab === 'recommend' && (
          <div className="space-y-6">
            {/* 알고리즘 설정 컨트롤 패널 */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-blue-400 bg-blue-400/10 px-2 py-0.5 rounded-md border border-blue-400/20">
                      확률 엔진 추천
                    </span>
                    <h2 className="text-xl font-bold text-white">4가지 통계 알고리즘 기반 생성기</h2>
                  </div>
                  <p className="text-xs md:text-sm text-slate-400 mt-1">
                    취향과 전략에 맞는 필터 알고리즘을 선택하고 1~5게임을 생성할 수 있습니다.
                  </p>
                </div>

                {/* 게임 수량 선택 */}
                <div className="flex items-center gap-3 bg-slate-950 p-2 rounded-xl border border-slate-800">
                  <span className="text-xs text-slate-400 font-semibold pl-1">생성 세트:</span>
                  {[1, 3, 5].map(cnt => (
                    <button
                      key={cnt}
                      onClick={() => setGameCount(cnt)}
                      className={`px-3 py-1 text-xs font-bold rounded-lg transition ${
                        gameCount === cnt
                          ? 'bg-blue-600 text-white shadow'
                          : 'text-slate-400 hover:text-white hover:bg-slate-800'
                      }`}
                    >
                      {cnt}게임
                    </button>
                  ))}
                </div>
              </div>

              {/* 4가지 알고리즘 선택 카드 */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {/* 1. 밸런스 황금비율 */}
                <div
                  onClick={() => setRecommendAlgorithm('balanced')}
                  className={`cursor-pointer p-4 rounded-xl border transition-all ${
                    recommendAlgorithm === 'balanced'
                      ? 'bg-blue-600/15 border-blue-500 shadow-lg shadow-blue-500/10'
                      : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <Scale className={`w-5 h-5 ${recommendAlgorithm === 'balanced' ? 'text-blue-400' : 'text-slate-500'}`} />
                    {recommendAlgorithm === 'balanced' && (
                      <span className="text-[10px] font-bold text-blue-300 bg-blue-500/20 px-1.5 py-0.5 rounded">선택됨</span>
                    )}
                  </div>
                  <h4 className="text-sm font-bold text-white">밸런스 추천 (황금비율)</h4>
                  <p className="text-xs text-slate-400 mt-1">
                    총합 120~160, 홀짝 3:3 또는 4:2, 연번 1쌍 이하를 철저히 검증하여 생성
                  </p>
                </div>

                {/* 2. 핫 넘버 (빈도 가중치) */}
                <div
                  onClick={() => setRecommendAlgorithm('hot')}
                  className={`cursor-pointer p-4 rounded-xl border transition-all ${
                    recommendAlgorithm === 'hot'
                      ? 'bg-rose-600/15 border-rose-500 shadow-lg shadow-rose-500/10'
                      : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <Flame className={`w-5 h-5 ${recommendAlgorithm === 'hot' ? 'text-rose-400' : 'text-slate-500'}`} />
                    {recommendAlgorithm === 'hot' && (
                      <span className="text-[10px] font-bold text-rose-300 bg-rose-500/20 px-1.5 py-0.5 rounded">선택됨</span>
                    )}
                  </div>
                  <h4 className="text-sm font-bold text-white">핫 넘버 (다빈도 가중치)</h4>
                  <p className="text-xs text-slate-400 mt-1">
                    역대 통산 및 최근 회차에서 가장 자주 당첨된 상위 번호들에 룰렛 가중치 부여
                  </p>
                </div>

                {/* 3. 콜드 넘버 (장기 미출현 회귀) */}
                <div
                  onClick={() => setRecommendAlgorithm('cold')}
                  className={`cursor-pointer p-4 rounded-xl border transition-all ${
                    recommendAlgorithm === 'cold'
                      ? 'bg-cyan-600/15 border-cyan-500 shadow-lg shadow-cyan-500/10'
                      : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <Snowflake className={`w-5 h-5 ${recommendAlgorithm === 'cold' ? 'text-cyan-400' : 'text-slate-500'}`} />
                    {recommendAlgorithm === 'cold' && (
                      <span className="text-[10px] font-bold text-cyan-300 bg-cyan-500/20 px-1.5 py-0.5 rounded">선택됨</span>
                    )}
                  </div>
                  <h4 className="text-sm font-bold text-white">콜드 넘버 (미출현 회귀)</h4>
                  <p className="text-xs text-slate-400 mt-1">
                    최근 10회 이상 미출현했거나 역대 최저 출현으로 회귀 가능성이 점쳐지는 번호 조합
                  </p>
                </div>

                {/* 4. AI 스마트 종합 */}
                <div
                  onClick={() => setRecommendAlgorithm('smart')}
                  className={`cursor-pointer p-4 rounded-xl border transition-all ${
                    recommendAlgorithm === 'smart'
                      ? 'bg-purple-600/15 border-purple-500 shadow-lg shadow-purple-500/10'
                      : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <Cpu className={`w-5 h-5 ${recommendAlgorithm === 'smart' ? 'text-purple-400' : 'text-slate-500'}`} />
                    {recommendAlgorithm === 'smart' && (
                      <span className="text-[10px] font-bold text-purple-300 bg-purple-500/20 px-1.5 py-0.5 rounded">선택됨</span>
                    )}
                  </div>
                  <h4 className="text-sm font-bold text-white">AI 스마트 혼합</h4>
                  <p className="text-xs text-slate-400 mt-1">
                    핫 3개 + 콜드 2개 + 밸런스 1개를 혼합 배분하고 번호대 균등 분산 필터 적용
                  </p>
                </div>
              </div>

              {/* 생성 실행 버튼 */}
              <div className="mt-5 flex justify-center">
                <button
                  onClick={handleGenerateRecommendation}
                  disabled={isGenerating}
                  className="w-full sm:w-auto px-8 py-3.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-extrabold text-sm md:text-base rounded-xl shadow-xl shadow-blue-600/25 flex items-center justify-center gap-2 transition-all transform active:scale-95 disabled:opacity-50"
                >
                  <Sparkles className={`w-5 h-5 ${isGenerating ? 'animate-spin' : ''}`} />
                  <span>{isGenerating ? '통계 시뮬레이션 추출 중...' : `선택 알고리즘으로 ${gameCount}게임 즉시 추천받기`}</span>
                </button>
              </div>
            </div>

            {/* 추천 생성 결과 리스트 */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  생성된 추천 조합 목록
                </h3>
                <span className="text-xs text-slate-500">
                  각 게임의 분석 점수와 역대 최고 당첨 이력을 함께 제공합니다.
                </span>
              </div>

              {generatedGames.map((game, index) => {
                const gameAnalysis = calculateLottoAnalysis(game);
                const gameMatch = matchAgainstHistory(game, historyData);

                return (
                  <div
                    key={index}
                    className="bg-slate-900/90 border border-slate-800 hover:border-slate-700/80 rounded-2xl p-4 md:p-5 shadow-lg transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                      {/* 게임 라벨 */}
                      <div className="flex items-center gap-2">
                        <span className="w-7 h-7 rounded-lg bg-slate-800 text-slate-300 font-black text-xs flex items-center justify-center border border-slate-700">
                          {String.fromCharCode(65 + index)}
                        </span>
                        <span className="text-xs font-semibold text-slate-400 sm:hidden">게임</span>
                      </div>

                      {/* 6개 로또 볼 렌더링 */}
                      <div className="flex items-center gap-2 flex-wrap">
                        {game.map(num => (
                          <LottoBall key={num} number={num} size="md" />
                        ))}
                      </div>

                      {/* 간이 통계 요약 태그 */}
                      {gameAnalysis && (
                        <div className="flex items-center gap-2 flex-wrap text-[11px]">
                          <span className="bg-slate-800 text-slate-300 px-2 py-0.5 rounded border border-slate-700">
                            합: <strong>{gameAnalysis.sum}</strong>
                          </span>
                          <span className="bg-slate-800 text-slate-300 px-2 py-0.5 rounded border border-slate-700">
                            홀짝: <strong>{gameAnalysis.oddEvenText}</strong>
                          </span>
                          <span className={`px-2 py-0.5 rounded font-black border ${gameAnalysis.gradeColor}`}>
                            적합도 {gameAnalysis.totalScore}점 ({gameAnalysis.grade})
                          </span>
                        </div>
                      )}
                    </div>

                    {/* 액션 버튼들 */}
                    <div className="flex items-center gap-2 self-end lg:self-center">
                      <button
                        onClick={() => copyToClipboard(game, `게임 ${String.fromCharCode(65 + index)}`)}
                        className="px-3 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-300 text-xs font-semibold rounded-lg border border-slate-700 flex items-center gap-1.5 transition"
                      >
                        <Copy className="w-3.5 h-3.5 text-slate-400" />
                        <span>복사</span>
                      </button>
                      <button
                        onClick={() => loadIntoAnalyzer(game)}
                        className="px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-semibold rounded-lg border border-amber-500/30 flex items-center gap-1.5 transition"
                      >
                        <ArrowRight className="w-3.5 h-3.5 text-amber-400" />
                        <span>내 분석기로 가져가기</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ========================================================
            TAB 3: 역대 로또 번호 히스토리 & 데이터 뷰어
           ======================================================== */}
        {activeTab === 'history' && (
          <div className="space-y-6">
            {/* 검색 및 필터 바 */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <History className="w-5 h-5 text-emerald-400" />
                    역대 당첨 번호 히스토리
                  </h2>
                  <p className="text-xs md:text-sm text-slate-400 mt-1">
                    동행복권 공인 최신 회차 데이터셋({historyData.length}회차 수록, 최신 {historyData[0]?.round || 1140}회)과 각 회차별 총합, 홀짝, 고저 태그를 실시간 확인하세요.
                  </p>
                </div>

                {/* 회차 번호 검색 & 볼 필터 리셋 */}
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="회차 번호 검색 (예: 1140)"
                      value={searchRound}
                      onChange={(e) => setSearchRound(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  {filterBall !== null && (
                    <button
                      onClick={() => setFilterBall(null)}
                      className="flex items-center gap-1 text-xs bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2.5 py-1.5 rounded-xl hover:bg-emerald-500/30"
                    >
                      <span>{filterBall}번 필터 해제</span>
                      <RotateCcw className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* 특정 번호 포함 필터링 칩들 */}
              <div className="mt-4 pt-3 border-t border-slate-800 flex items-center gap-2 overflow-x-auto pb-1 text-xs">
                <span className="text-slate-400 font-semibold shrink-0 flex items-center gap-1">
                  <Filter className="w-3.5 h-3.5" />
                  포함 번호 필터:
                </span>
                {[7, 12, 14, 19, 21, 28, 33, 34, 40, 45].map(b => (
                  <button
                    key={b}
                    onClick={() => setFilterBall(filterBall === b ? null : b)}
                    className={`shrink-0 px-2 py-0.5 rounded-full font-bold transition ${
                      filterBall === b
                        ? 'bg-emerald-500 text-slate-950 shadow'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {b}번
                  </button>
                ))}
              </div>
            </div>

            {/* 히스토리 테이블 / 리스트 */}
            <div className="space-y-3">
              {filteredHistory.length === 0 ? (
                <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-12 text-center text-slate-500 text-sm">
                  검색 조건에 일치하는 회차 기록이 없습니다.
                </div>
              ) : (
                filteredHistory.map(item => {
                  const sum = item.numbers.reduce((a, b) => a + b, 0);
                  const odd = item.numbers.filter(n => n % 2 !== 0).length;
                  const even = 6 - odd;
                  const low = item.numbers.filter(n => n <= 22).length;
                  const high = 6 - low;

                  return (
                    <div
                      key={item.round}
                      className="bg-slate-900/80 border border-slate-800/90 rounded-2xl p-4 sm:p-5 shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      {/* 회차 및 날짜 */}
                      <div className="flex items-center gap-3">
                        <div className="bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800 text-center min-w-[76px]">
                          <span className="text-xs text-slate-400 font-semibold block">제</span>
                          <span className="text-base font-black text-amber-400">{item.round}</span>
                          <span className="text-xs text-slate-400 font-semibold block">회</span>
                        </div>
                        <div>
                          <div className="text-xs text-slate-400 font-medium">{item.date} 추첨</div>
                          <div className="flex items-center gap-1.5 mt-1 flex-wrap text-[11px]">
                            <span className="bg-slate-800/80 text-slate-300 px-2 py-0.5 rounded border border-slate-750">
                              합계: <strong>{sum}</strong>
                            </span>
                            <span className="bg-slate-800/80 text-slate-300 px-2 py-0.5 rounded border border-slate-750">
                              홀짝: <strong>{odd}:{even}</strong>
                            </span>
                            <span className="bg-slate-800/80 text-slate-300 px-2 py-0.5 rounded border border-slate-750">
                              고저: <strong>{low}:{high}</strong>
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* 당첨 번호 6개 + 보너스 번호 */}
                      <div className="flex items-center gap-2 flex-wrap">
                        {item.numbers.map(num => (
                          <div
                            key={num}
                            onClick={() => setFilterBall(num)}
                            className="cursor-pointer"
                            title={`클릭 시 ${num}번 포함 회차만 필터링`}
                          >
                            <LottoBall number={num} size="md" />
                          </div>
                        ))}
                        <div className="text-slate-500 font-bold px-1">+</div>
                        <div
                          onClick={() => setFilterBall(item.bonus)}
                          className="cursor-pointer"
                          title={`보너스 번호 (${item.bonus})`}
                        >
                          <LottoBall number={item.bonus} size="md" isBonus={true} />
                        </div>
                      </div>

                      {/* 내 분석기로 불러오기 */}
                      <button
                        onClick={() => loadIntoAnalyzer(item.numbers)}
                        className="self-end lg:self-center px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 rounded-xl border border-slate-700 flex items-center gap-1.5 transition"
                      >
                        <span>이 번호 분석</span>
                        <ArrowRight className="w-3.5 h-3.5 text-emerald-400" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* ========================================================
            TAB 4: 1~45 번호별 통계 & 차트
           ======================================================== */}
        {activeTab === 'stats' && (
          <div className="space-y-6">
            {/* 상단 Top 5 / Bottom 5 요약 카드 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* 역대 최다 출현 Top 5 */}
              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Flame className="w-5 h-5 text-rose-400" />
                    <h3 className="text-base font-bold text-white">역대 최다 출현 번호 (Top 5)</h3>
                  </div>
                  <span className="text-[11px] text-rose-300 bg-rose-500/10 px-2 py-0.5 rounded-full border border-rose-500/20">
                    Hot Numbers
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-2 text-center">
                  {top5Balls.map((item, idx) => (
                    <div key={item.num} className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800">
                      <div className="text-[10px] font-bold text-amber-400 mb-1">{idx + 1}위</div>
                      <div className="flex justify-center my-1">
                        <LottoBall number={item.num} size="md" />
                      </div>
                      <div className="text-xs font-black text-slate-200 mt-1">{item.count}회</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 역대 최소 출현 Bottom 5 */}
              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Snowflake className="w-5 h-5 text-cyan-400" />
                    <h3 className="text-base font-bold text-white">역대 최저 출현 번호 (Bottom 5)</h3>
                  </div>
                  <span className="text-[11px] text-cyan-300 bg-cyan-500/10 px-2 py-0.5 rounded-full border border-cyan-500/20">
                    Cold Numbers
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-2 text-center">
                  {bottom5Balls.map((item, idx) => (
                    <div key={item.num} className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800">
                      <div className="text-[10px] font-bold text-cyan-400 mb-1">{45 - idx}위</div>
                      <div className="flex justify-center my-1">
                        <LottoBall number={item.num} size="md" />
                      </div>
                      <div className="text-xs font-black text-slate-200 mt-1">{item.count}회</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 번호대별 (색상대별) 누적 출현 점유율 바 */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl">
              <h3 className="text-sm font-bold text-white mb-2 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-purple-400" />
                색상대(번호대)별 누적 출현 비중
              </h3>
              <p className="text-xs text-slate-400 mb-4">
                로또 6/45 전 회차 누적 통계 기준 각 10개 번호 구간별 점유율입니다.
              </p>

              {/* 통합 프로그레스 바 */}
              <div className="h-6 w-full rounded-xl overflow-hidden flex shadow-inner bg-slate-950 border border-slate-800">
                <div
                  className="bg-amber-500 hover:opacity-90 transition flex items-center justify-center text-[11px] font-black text-slate-950"
                  style={{ width: `${(colorGroupStats.yellow / colorGroupStats.total) * 100}%` }}
                  title={`노랑(1~10): ${((colorGroupStats.yellow / colorGroupStats.total) * 100).toFixed(1)}%`}
                >
                  {((colorGroupStats.yellow / colorGroupStats.total) * 100).toFixed(1)}%
                </div>
                <div
                  className="bg-blue-600 hover:opacity-90 transition flex items-center justify-center text-[11px] font-black text-white"
                  style={{ width: `${(colorGroupStats.blue / colorGroupStats.total) * 100}%` }}
                  title={`파랑(11~20): ${((colorGroupStats.blue / colorGroupStats.total) * 100).toFixed(1)}%`}
                >
                  {((colorGroupStats.blue / colorGroupStats.total) * 100).toFixed(1)}%
                </div>
                <div
                  className="bg-rose-600 hover:opacity-90 transition flex items-center justify-center text-[11px] font-black text-white"
                  style={{ width: `${(colorGroupStats.red / colorGroupStats.total) * 100}%` }}
                  title={`빨강(21~30): ${((colorGroupStats.red / colorGroupStats.total) * 100).toFixed(1)}%`}
                >
                  {((colorGroupStats.red / colorGroupStats.total) * 100).toFixed(1)}%
                </div>
                <div
                  className="bg-slate-500 hover:opacity-90 transition flex items-center justify-center text-[11px] font-black text-white"
                  style={{ width: `${(colorGroupStats.gray / colorGroupStats.total) * 100}%` }}
                  title={`회색(31~40): ${((colorGroupStats.gray / colorGroupStats.total) * 100).toFixed(1)}%`}
                >
                  {((colorGroupStats.gray / colorGroupStats.total) * 100).toFixed(1)}%
                </div>
                <div
                  className="bg-emerald-600 hover:opacity-90 transition flex items-center justify-center text-[11px] font-black text-white"
                  style={{ width: `${(colorGroupStats.green / colorGroupStats.total) * 100}%` }}
                  title={`초록(41~45): ${((colorGroupStats.green / colorGroupStats.total) * 100).toFixed(1)}%`}
                >
                  {((colorGroupStats.green / colorGroupStats.total) * 100).toFixed(1)}%
                </div>
              </div>

              {/* 범례 */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-4 text-xs">
                <div className="flex items-center gap-2 text-slate-300">
                  <span className="w-3 h-3 rounded-full bg-amber-500" />
                  <span>1~10번: {colorGroupStats.yellow}회</span>
                </div>
                <div className="flex items-center gap-2 text-slate-300">
                  <span className="w-3 h-3 rounded-full bg-blue-600" />
                  <span>11~20번: {colorGroupStats.blue}회</span>
                </div>
                <div className="flex items-center gap-2 text-slate-300">
                  <span className="w-3 h-3 rounded-full bg-rose-600" />
                  <span>21~30번: {colorGroupStats.red}회</span>
                </div>
                <div className="flex items-center gap-2 text-slate-300">
                  <span className="w-3 h-3 rounded-full bg-slate-500" />
                  <span>31~40번: {colorGroupStats.gray}회</span>
                </div>
                <div className="flex items-center gap-2 text-slate-300">
                  <span className="w-3 h-3 rounded-full bg-emerald-600" />
                  <span>41~45번(5개): {colorGroupStats.green}회</span>
                </div>
              </div>
            </div>

            {/* 1부터 45번 전수 빈도수 히트맵 & 상세 바 차트 */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-amber-400" />
                  1~45 전체 번호별 누적 출현 빈도수 뷰
                </h3>
                <span className="text-xs text-slate-400">평균: 약 177회</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5">
                {Array.from({ length: 45 }, (_, i) => i + 1).map(num => {
                  const count = CUMULATIVE_BALL_STATS[num] || 0;
                  const ratio = (count / 200) * 100;
                  const isHigh = count >= 185;
                  const isLow = count <= 165;

                  return (
                    <div
                      key={num}
                      className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/80 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2">
                        <LottoBall number={num} size="sm" />
                        <div>
                          <div className="text-xs font-black text-white">{count}회</div>
                          <div className="text-[10px] text-slate-500">
                            {isHigh ? (
                              <span className="text-rose-400 font-bold">다빈도</span>
                            ) : isLow ? (
                              <span className="text-cyan-400 font-bold">저빈도</span>
                            ) : (
                              '적정 빈도'
                            )}
                          </div>
                        </div>
                      </div>

                      {/* 미니 가로 바 */}
                      <div className="w-14 bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isHigh ? 'bg-rose-500' : isLow ? 'bg-cyan-500' : 'bg-amber-400'
                          }`}
                          style={{ width: `${ratio}%` }}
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

      {/* 푸터 영역 및 공식 면책 조항 */}
      <footer className="bg-slate-900 border-t border-slate-800 mt-12 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-3">
          <div className="flex items-center justify-center gap-2 text-amber-400 font-bold text-sm">
            <ShieldAlert className="w-4 h-4" />
            <span>건전 복권 구매 및 확률 통계 안내</span>
          </div>
          <p className="text-xs text-slate-400 max-w-2xl mx-auto leading-relaxed">
            로또 6/45의 모든 추첨은 매 회 독립시행으로 진행되며, 수학적으로 모든 공의 당첨 확률(1/8,145,060)은 동일합니다. 본 웹 애플리케이션에서 제공하는 통계 수치, 적합도 점수, AI 번호 추천 알고리즘은 사용자의 재미와 데이터 분석 참고를 위해 제작된 것으로 당첨을 보장하지 않습니다. 과도한 복권 몰입을 지양하고 건전한 여가로 즐겨주시기 바랍니다.
          </p>
          <div className="text-[11px] text-slate-600 pt-2 border-t border-slate-800/80">
            © 2026 LOTTO 6/45 Statistics Engine. All rights reserved.
          </div>
        </div>
      </footer>

      {/* AI 로또 도사 럭키봇 챗봇 위젯 */}
      <LottoChatbot
        historyData={chatbotHistoryData}
        selectedNumbers={selectedNumbers}
        onApplyNumbers={handleApplyChatbotNumbers}
      />
    </div>
  );
}