// Vercel Serverless Function: 동행복권 API 프록시 및 데이터 정규화 엔드포인트
export default async function handler(req: any, res: any) {
  // CORS 및 헤더 설정
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  // 쿼리 파라미터 추출
  const { drwNo } = req.query || {};

  if (!drwNo) {
    res.status(400).json({ returnValue: 'fail', message: 'drwNo(회차 번호) 파라미터가 필요합니다.' });
    return;
  }

  try {
    // 동행복권 최신 6/45 API 호출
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
      // 날짜 포맷팅 (YYYYMMDD -> YYYY-MM-DD)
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

      res.status(200).json({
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
        round: Number(item.ltEpsd),
        date: formattedDate,
        numbers,
        bonus: item.bnsWnNo
      });
    } else {
      res.status(200).json({ returnValue: 'fail', message: '해당 회차 정보가 없습니다.' });
    }
  } catch (error) {
    console.error('[Vercel API Error]:', error);
    res.status(500).json({ returnValue: 'fail', message: '프록시 서버리스 요청 처리 중 오류가 발생했습니다.' });
  }
}
