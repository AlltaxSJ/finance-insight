/**
 * Vercel Serverless Function — Gemini AI 투자자 관점 재무 분석 프록시
 * POST /api/analyze
 * Body: { corpName, year, reportType, financialData }
 */

// 우선순위 순 — 최신 모델부터 시도, lite는 마지막 폴백
const GEMINI_MODELS = [
  'gemini-2.5-flash',
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
]
const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models'

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function buildPrompt(corpName, year, reportType, financialData) {
  const reportLabels = {
    '11011': '사업보고서(연간)',
    '11012': '반기보고서',
    '11013': '1분기보고서',
    '11014': '3분기보고서',
  }
  const reportLabel = reportLabels[reportType] || reportType

  const fmt = (amount) => {
    if (!amount || amount === '-') return '정보 없음'
    const num = parseInt(amount.replace(/,/g, ''), 10)
    if (isNaN(num)) return amount
    const sign = num < 0 ? '-' : ''
    const abs = Math.abs(num)
    if (abs >= 1e12) return `${sign}${(abs / 1e12).toFixed(1)}조원`
    if (abs >= 1e8) return `${sign}${(abs / 1e8).toFixed(0)}억원`
    return `${sign}${(abs / 1e4).toFixed(0)}만원`
  }

  const calcRate = (a, b) => {
    const av = parseInt((a || '0').replace(/,/g, ''), 10)
    const bv = parseInt((b || '0').replace(/,/g, ''), 10)
    if (!bv) return null
    const rate = ((av - bv) / Math.abs(bv)) * 100
    return rate.toFixed(1)
  }

  const cfsData = financialData.filter(d => d.fs_div === 'CFS')
  const ofsData = financialData.filter(d => d.fs_div === 'OFS')
  const mainData = cfsData.length > 0 ? cfsData : ofsData
  const fsType = cfsData.length > 0 ? '연결재무제표' : '재무제표'

  const get = (nm) => mainData.find(d => d.account_nm === nm)

  const asset = get('자산총계')
  const liability = get('부채총계')
  const equity = get('자본총계')
  const revenue = get('매출액')
  const opProfit = get('영업이익')
  const netIncome = get('당기순이익(손실)')
  const currentAsset = get('유동자산')
  const currentLiab = get('유동부채')

  const lines = []
  if (asset)       lines.push(`자산총계: 당기 ${fmt(asset.thstrm_amount)} / 전기 ${fmt(asset.frmtrm_amount)} / 전전기 ${fmt(asset.bfefrmtrm_amount)}`)
  if (liability)   lines.push(`부채총계: 당기 ${fmt(liability.thstrm_amount)} / 전기 ${fmt(liability.frmtrm_amount)}`)
  if (equity)      lines.push(`자본총계: 당기 ${fmt(equity.thstrm_amount)} / 전기 ${fmt(equity.frmtrm_amount)}`)
  if (currentAsset) lines.push(`유동자산: 당기 ${fmt(currentAsset.thstrm_amount)}`)
  if (currentLiab)  lines.push(`유동부채: 당기 ${fmt(currentLiab.thstrm_amount)}`)
  if (revenue)     lines.push(`매출액: 당기 ${fmt(revenue.thstrm_amount)} / 전기 ${fmt(revenue.frmtrm_amount)} / 전전기 ${fmt(revenue.bfefrmtrm_amount)}`)
  if (opProfit)    lines.push(`영업이익: 당기 ${fmt(opProfit.thstrm_amount)} / 전기 ${fmt(opProfit.frmtrm_amount)} / 전전기 ${fmt(opProfit.bfefrmtrm_amount)}`)
  if (netIncome)   lines.push(`당기순이익: 당기 ${fmt(netIncome.thstrm_amount)} / 전기 ${fmt(netIncome.frmtrm_amount)}`)

  const revenueGrowth = revenue ? calcRate(revenue.thstrm_amount, revenue.frmtrm_amount) : null
  const opGrowth = opProfit ? calcRate(opProfit.thstrm_amount, opProfit.frmtrm_amount) : null

  const calcRatio = (a, b) => {
    const av = parseInt((a || '0').replace(/,/g, ''), 10)
    const bv = parseInt((b || '0').replace(/,/g, ''), 10)
    if (!bv) return null
    return ((av / bv) * 100).toFixed(1)
  }

  const opMargin = (revenue && opProfit) ? calcRatio(opProfit.thstrm_amount, revenue.thstrm_amount) : null
  const netMargin = (revenue && netIncome) ? calcRatio(netIncome.thstrm_amount, revenue.thstrm_amount) : null
  const debtRatio = (equity && liability) ? calcRatio(liability.thstrm_amount, equity.thstrm_amount) : null

  const ratioLines = []
  if (revenueGrowth !== null) ratioLines.push(`매출 성장률(YoY): ${revenueGrowth}%`)
  if (opGrowth !== null) ratioLines.push(`영업이익 성장률(YoY): ${opGrowth}%`)
  if (opMargin !== null) ratioLines.push(`영업이익률: ${opMargin}%`)
  if (netMargin !== null) ratioLines.push(`순이익률: ${netMargin}%`)
  if (debtRatio !== null) ratioLines.push(`부채비율: ${debtRatio}%`)

  return `당신은 국내 증권사 수석 애널리스트입니다. 개인 투자자가 쉽게 이해할 수 있도록 투자자 관점에서 명확하고 친근하게 분석해주세요.

## 분석 대상
- 기업명: ${corpName}
- 기준: ${year}년 ${reportLabel} (${fsType})

## 주요 재무 데이터
${lines.join('\n')}

## 사전 계산된 주요 지표
${ratioLines.join('\n')}

---

위 데이터를 바탕으로 아래 형식에 맞춰 **투자자 관점 분석 리포트**를 작성해주세요.
각 섹션 제목은 반드시 "## 섹션명" 형식으로 작성하고, 핵심 수치는 **굵게** 표시하세요.

## 한줄 투자 의견
(이 회사를 한 문장으로 평가. 예: "안정적인 실적을 바탕으로 꾸준한 성장세를 보이는 기업입니다.")

## 투자 매력도 평가
별점으로 평가해주세요 (★ 5개 만점):
- 성장성: ★★★☆☆
- 수익성: ★★★★☆
- 안전성: ★★★★★
- 종합: ★★★★☆
(실제 데이터에 기반해 정확하게 별점을 부여하고, 각 항목 옆에 간단한 이유를 한 줄로 설명)

## 성장성 분석
매출과 이익이 늘고 있는지, 얼마나 빠르게 성장하는지 설명. 최근 3년 추세 포함. 투자자가 이해하기 쉽게 "매년 얼마씩 늘었다" 식으로 설명.

## 수익성 분석
영업이익률과 순이익률이 어느 수준인지, 동종업계 평균과 비교하면 어떤지 설명. "100원 팔면 X원이 남는다"는 방식으로 표현.

## 재무 안전성 분석
부채비율, 유동비율 등을 바탕으로 빚이 얼마나 있는지, 갑작스러운 위기에 버틸 수 있는지 설명. 일반인도 이해하기 쉬운 비유 포함.

## 투자 시 주목할 점
투자자가 반드시 알아야 할 긍정적 신호와 위험 요소를 각 2~3가지씩 불릿으로 정리.
- ✅ 긍정 신호:
- ⚠️ 위험 요소:

## 투자자 결론
이 회사에 투자를 고려하는 개인 투자자에게 전달하는 최종 메시지. 어떤 투자 성향의 사람에게 적합한지 포함.

---
**주의**: 전문 용어는 반드시 괄호로 쉬운 설명을 추가하세요. 예: 영업이익률(=100원어치 팔았을 때 실제로 남는 돈의 비율)
이 분석은 참고용이며 실제 투자 결정에 앞서 전문가 상담을 권장한다는 면책 문구를 마지막에 한 줄로 추가하세요.`
}

async function callGemini(model, apiKey, prompt, retries = 2) {
  const url = `${GEMINI_API_BASE}/${model}:generateContent?key=${apiKey}`
  const body = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 2000,
    },
  }

  for (let attempt = 0; attempt <= retries; attempt++) {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    if (response.status === 429) {
      // Rate limit — 응답에서 retryDelay 읽기, 없으면 10초 대기
      let waitMs = 10000
      try {
        const errBody = await response.json()
        const retryDelay = errBody?.error?.details?.find(d => d.retryDelay)?.retryDelay
        if (retryDelay) {
          const secs = parseInt(retryDelay.replace('s', ''), 10)
          waitMs = Math.min(secs * 1000, 30000) // 최대 30초
        }
      } catch { /* ignore */ }

      if (attempt < retries) {
        console.log(`${model} rate limited, ${waitMs / 1000}초 후 재시도 (${attempt + 1}/${retries})`)
        await sleep(waitMs)
        continue
      }
      throw new Error(`RATE_LIMIT:${model}`)
    }

    if (response.status === 404) {
      throw new Error(`NOT_FOUND:${model}`)
    }

    if (!response.ok) {
      const err = await response.text()
      throw new Error(`HTTP_ERROR:${response.status}:${model}`)
    }

    const data = await response.json()
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text
    if (!text) throw new Error('Gemini 응답에서 텍스트를 추출할 수 없습니다.')
    return text
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' })
  }

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    return res.status(500).json({ error: '서버 설정 오류: Gemini API 키가 구성되지 않았습니다.' })
  }

  const { corpName, year, reportType, financialData } = req.body || {}
  if (!corpName || !year || !financialData || !Array.isArray(financialData)) {
    return res.status(400).json({ error: '필수 파라미터가 누락되었습니다.' })
  }

  const prompt = buildPrompt(corpName, year, reportType, financialData)

  let allRateLimited = true

  for (const model of GEMINI_MODELS) {
    try {
      const analysis = await callGemini(model, apiKey, prompt)
      return res.status(200).json({ analysis, model })
    } catch (err) {
      const msg = err.message || ''
      if (msg.startsWith('NOT_FOUND:')) {
        console.warn(`${model} 모델을 찾을 수 없음, 다음 모델로`)
        continue
      }
      if (msg.startsWith('RATE_LIMIT:')) {
        console.warn(`${model} rate limit 초과, 다음 모델로`)
        continue
      }
      if (msg.startsWith('HTTP_ERROR:')) {
        console.warn(`${model} HTTP 오류:`, msg)
        continue
      }
      allRateLimited = false
      console.warn(`${model} 호출 실패:`, msg)
    }
  }

  const errorMsg = allRateLimited
    ? 'API 요청 한도를 초과했습니다. 잠시 후(1~2분 뒤) 다시 시도해주세요. (무료 티어 분당 요청 제한)'
    : 'Gemini AI 분석에 실패하였습니다. 잠시 후 다시 시도해주세요.'

  return res.status(429).json({ error: errorMsg })
}
