import { useState, useEffect } from 'react'
import { fetchFinancialData, REPORT_CODES, getYearOptions } from '../utils/api'
import FinancialCharts from './FinancialCharts'
import AIAnalysis from './AIAnalysis'

export default function FinancialDashboard({ company }) {
  const yearOptions = getYearOptions()
  const [year, setYear] = useState(yearOptions[0])
  const [reportCode, setReportCode] = useState('11011')
  const [fsType, setFsType] = useState('CFS')

  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [hasCfs, setHasCfs] = useState(true)

  const reportLabel = REPORT_CODES.find(r => r.value === reportCode)?.label || ''

  useEffect(() => {
    loadData()
  }, [company.corp_code, year, reportCode])

  const loadData = async () => {
    setLoading(true)
    setError(null)
    try {
      const list = await fetchFinancialData(company.corp_code, year, reportCode)
      setData(list)
      const cfsExists = list.some(d => d.fs_div === 'CFS')
      setHasCfs(cfsExists)
      setFsType(cfsExists ? 'CFS' : 'OFS')
    } catch (err) {
      setError(err.message)
      setData([])
    } finally {
      setLoading(false)
    }
  }

  const isLoaded = !loading && !error && data.length > 0

  return (
    <div className="space-y-6">
      {/* 회사 정보 헤더 */}
      <div className="card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-700 rounded-2xl flex items-center justify-center text-white font-bold text-lg flex-shrink-0">
            {company.corp_name[0]}
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">{company.corp_name}</h2>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-xs text-slate-400">고유번호 {company.corp_code}</span>
              {company.stock_code && (
                <>
                  <span className="text-slate-200">·</span>
                  <span className="badge bg-blue-50 text-blue-600">상장 {company.stock_code}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* 조회 조건 선택 */}
        <div className="flex flex-wrap gap-2">
          <select
            value={year}
            onChange={e => setYear(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-400 cursor-pointer"
          >
            {yearOptions.map(y => (
              <option key={y} value={y}>{y}년</option>
            ))}
          </select>

          <select
            value={reportCode}
            onChange={e => setReportCode(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-400 cursor-pointer"
          >
            {REPORT_CODES.map(r => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </select>

          <button
            onClick={loadData}
            disabled={loading}
            className="btn-primary text-sm px-4 py-2"
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                조회 중
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                조회
              </>
            )}
          </button>
        </div>
      </div>

      {/* 로딩 스켈레톤 */}
      {loading && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="card p-4 space-y-2">
                <div className="skeleton h-3 w-16 rounded" />
                <div className="skeleton h-6 w-24 rounded" />
                <div className="skeleton h-3 w-12 rounded" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="card h-64">
                <div className="skeleton h-4 w-32 rounded mb-4" />
                <div className="skeleton h-full rounded-lg" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 에러 */}
      {error && !loading && (
        <div className="card border-red-100">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div>
              <h3 className="font-semibold text-red-700 mb-1">데이터 조회 실패</h3>
              <p className="text-sm text-red-600">{error}</p>
              <p className="text-xs text-slate-400 mt-2">
                다른 연도 또는 보고서 종류를 선택해보세요. (예: 일부 기업은 특정 분기 보고서를 제출하지 않을 수 있습니다)
              </p>
              <button onClick={loadData} className="mt-2 text-sm text-blue-500 hover:text-blue-700 underline">
                다시 조회
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 데이터 없음 */}
      {!loading && !error && data.length === 0 && (
        <div className="card text-center py-12">
          <svg className="w-14 h-14 mx-auto mb-4 text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <p className="text-slate-500 font-medium mb-1">조회된 데이터가 없습니다</p>
          <p className="text-sm text-slate-400">
            {year}년 {reportLabel}가 공시되지 않았을 수 있습니다. 연도 또는 보고서 종류를 변경해보세요.
          </p>
        </div>
      )}

      {/* 차트 영역 */}
      {isLoaded && (
        <>
          {/* 연결/개별 탭 */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl w-fit">
            {hasCfs && (
              <button
                onClick={() => setFsType('CFS')}
                className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all ${
                  fsType === 'CFS'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                연결재무제표
              </button>
            )}
            <button
              onClick={() => setFsType('OFS')}
              className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all ${
                fsType === 'OFS'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              개별재무제표
            </button>
          </div>

          {/* 재무 차트 */}
          <FinancialCharts data={data} fsType={fsType} />

          {/* AI 분석 구분선 */}
          <div className="flex items-center gap-4 py-2">
            <div className="flex-1 h-px bg-slate-200" />
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest whitespace-nowrap">
              AI 투자 분석
            </span>
            <div className="flex-1 h-px bg-slate-200" />
          </div>

          {/* AI 분석 */}
          <AIAnalysis
            corpName={company.corp_name}
            year={year}
            reportType={reportCode}
            financialData={data}
          />
        </>
      )}
    </div>
  )
}
