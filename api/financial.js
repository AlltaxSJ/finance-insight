/**
 * Vercel Serverless Function — OpenDart 단일회사 주요계정 API 프록시
 * GET /api/financial?corp_code=...&bsns_year=...&reprt_code=...
 */

const DART_ERROR_MESSAGES = {
  '010': '등록되지 않은 API 키입니다.',
  '011': '사용할 수 없는 API 키입니다.',
  '012': '접근할 수 없는 IP입니다.',
  '013': '조회된 데이터가 없습니다. 해당 연도/보고서의 공시 데이터가 존재하지 않을 수 있습니다.',
  '014': '파일이 존재하지 않습니다.',
  '020': '요청 제한을 초과하였습니다.',
  '100': '잘못된 파라미터 값입니다.',
  '101': '부적절한 접근입니다.',
  '800': '시스템 점검 중입니다. 잠시 후 다시 시도해주세요.',
  '900': '서버 오류가 발생하였습니다.',
  '901': 'API 키의 개인정보 보유기간이 만료되었습니다.',
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' })
  }

  const { corp_code, bsns_year, reprt_code } = req.query

  if (!corp_code || !bsns_year || !reprt_code) {
    return res.status(400).json({ error: 'corp_code, bsns_year, reprt_code는 필수 파라미터입니다.' })
  }

  const apiKey = process.env.DART_API_KEY
  if (!apiKey) {
    return res.status(500).json({ error: '서버 설정 오류: API 키가 구성되지 않았습니다.' })
  }

  const url = new URL('https://opendart.fss.or.kr/api/fnlttSinglAcnt.json')
  url.searchParams.set('crtfc_key', apiKey)
  url.searchParams.set('corp_code', corp_code)
  url.searchParams.set('bsns_year', bsns_year)
  url.searchParams.set('reprt_code', reprt_code)

  try {
    const response = await fetch(url.toString())
    if (!response.ok) {
      return res.status(502).json({ error: `OpenDart API 응답 오류: HTTP ${response.status}` })
    }

    const data = await response.json()

    if (data.status !== '000') {
      const message = DART_ERROR_MESSAGES[data.status] || data.message || '알 수 없는 오류'
      return res.status(400).json({ error: message, status: data.status })
    }

    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate')
    return res.status(200).json(data)
  } catch (err) {
    console.error('OpenDart API 호출 실패:', err)
    return res.status(502).json({ error: 'OpenDart API에 연결할 수 없습니다.' })
  }
}
