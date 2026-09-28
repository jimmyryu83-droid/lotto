# 🎱 로또 6/45 AI 통계 및 번호 추천 시스템 (LOTTO 6/45 Pro AI Engine)

동행복권 공인 데이터를 실시간으로 자동 연동하여 정밀 분석, 과거 당첨 매칭, AI 기반 번호 추천 및 1~45번 볼 통계를 제공하는 고성능 웹 애플리케이션입니다.

---

## ✨ 주요 기능

1. **내 번호 정밀 분석기 (Analyzer)**
   - 선택한 6개 번호의 총합 점수, 홀짝 비율, 고저(1~22 / 23~45) 비율 분석
   - 연속 번호(연번) 쌍 개수 및 AC값(산술적 복잡도), 끝자리수 패턴 실시간 점수화
   - 과거 역대 전 회차와의 1등~5등 당첨 이력 시뮬레이션 매칭

2. **AI 스마트 번호 추천기 (Generator)**
   - **황금 밸런스 조합**: 과거 최다 당첨 구간(총합 120~165, 홀짝 3:3 등) 필터링
   - **핫 넘버(Hot Numbers)**: 최근 다출현 번호에 가중치를 둔 공격적 조합
   - **콜드 넘버(Cold Numbers)**: 최근 미출현 및 회귀 가능성 번호에 가중치를 둔 조합
   - **AI 스마트 종합**: 핫 넘버 3개 + 콜드 넘버 2개 + 밸런스 1개 최적 배분

3. **역대 회차 실시간 자동 동기화 (Sync Engine)**
   - 오늘 날짜 기준 최신 회차 번호 자동 계산
   - Vite 프록시(`/api/lotto`) 및 Vercel Serverless Function을 통한 CORS 방지 동행복권 실시간 데이터 수집
   - 로컬 스토리지(`localStorage`) 지능형 캐싱으로 0초 초고속 렌더링

4. **1~45번 볼 출현 통계 (Statistics)**
   - 역대 최다(Top 5) / 최소(Bottom 5) 출현 번호 및 출현 횟수
   - 색상대별(노랑/파랑/빨강/회색/초록) 분포 비율 차트

---

## 🛠️ 기술 스택 (Tech Stack)

- **Frontend**: React 18, TypeScript, Tailwind CSS, Lucide React
- **Build Tool**: Vite
- **Deployment & Serverless**: Vercel (Serverless Function `/api/lotto`)

---

## 🚀 로컬 실행 방법

```bash
# 패키지 설치
npm install

# 개발 서버 실행
npm run dev
```

브라우저에서 `http://localhost:5173/` 접속

---

## ☁️ Vercel 배포 방법

1. GitHub 리포지토리(`https://github.com/jimmyryu83-droid/lotto.git`)를 Vercel 대시보드에 Import합니다.
2. Framework Preset은 **Vite**로 자동 감지됩니다.
3. 별도의 환경 변수 설정 없이 바로 **Deploy** 버튼을 누르면 배포가 완료됩니다.
   - 프로젝트에 포함된 `api/lotto.ts` 및 `vercel.json`에 의해 배포 환경에서도 동행복권 API 프록시가 완벽하게 작동합니다.
