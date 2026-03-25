/**
 * API 호출 유틸리티
 * 개발 환경: Vite 프록시를 통해 /api/* 호출
 * 배포 환경: Vercel 서버리스 함수로 직접 라우팅
 */

/**
 * OpenDart 단일회사 주요계정 조회
 * @param {string} corpCode - 기업 고유번호 (8자리)
 * @param {string} year - 사업연도 (4자리)
 * @param {string} reportCode - 보고서 코드 (11011/11012/11013/11014)
 * @returns {Promise<Array>} 재무 계정 목록
 */
export async function fetchFinancialData(corpCode, year, reportCode) {
  const params = new URLSearchParams({
    corp_code: corpCode,
    bsns_year: year,
    reprt_code: reportCode,
  })

  const res = await fetch(`/api/financial?${params}`)
  const data = await res.json()

  if (!res.ok) {
    throw new Error(data.error || '재무 데이터를 불러오는 데 실패했습니다.')
  }

  return data.list || []
}

/**
 * Gemini AI 재무 분석 요청
 * @param {string} corpName - 기업명
 * @param {string} year - 사업연도
 * @param {string} reportType - 보고서 코드
 * @param {Array} financialData - 재무 데이터 목록
 * @returns {Promise<{analysis: string, model: string}>}
 */
export async function analyzeFinancials(corpName, year, reportType, financialData) {
  const res = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ corpName, year, reportType, financialData }),
  })

  const data = await res.json()

  if (!res.ok) {
    throw new Error(data.error || 'AI 분석 요청에 실패했습니다.')
  }

  return data
}

/**
 * 숫자 문자열을 조/억/만 단위로 포맷
 * @param {string} amountStr - "9,999,999,999" 형식의 문자열
 * @returns {string}
 */
export function formatAmount(amountStr) {
  if (!amountStr || amountStr === '-') return '-'
  const num = parseInt(amountStr.replace(/,/g, ''), 10)
  if (isNaN(num)) return amountStr

  const abs = Math.abs(num)
  const sign = num < 0 ? '-' : ''

  if (abs >= 1e12) return `${sign}${(abs / 1e12).toFixed(1)}조`
  if (abs >= 1e8) return `${sign}${(abs / 1e8).toFixed(0)}억`
  if (abs >= 1e4) return `${sign}${(abs / 1e4).toFixed(0)}만`
  return `${sign}${abs.toLocaleString()}`
}

/**
 * 금액 문자열을 순수 숫자(억 단위)로 변환 — 차트용
 * @param {string} amountStr
 * @returns {number}
 */
export function amountToUk(amountStr) {
  if (!amountStr || amountStr === '-') return 0
  const num = parseInt(amountStr.replace(/,/g, ''), 10)
  return isNaN(num) ? 0 : Math.round(num / 1e8)
}

export const REPORT_CODES = [
  { value: '11011', label: '사업보고서 (연간)' },
  { value: '11012', label: '반기보고서' },
  { value: '11013', label: '1분기보고서' },
  { value: '11014', label: '3분기보고서' },
]

export const CURRENT_YEAR = new Date().getFullYear()

export function getYearOptions() {
  const years = []
  for (let y = CURRENT_YEAR - 1; y >= 2015; y--) {
    years.push(String(y))
  }
  return years
}
