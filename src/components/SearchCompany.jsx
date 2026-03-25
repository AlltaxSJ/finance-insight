import { useState, useEffect, useRef, useCallback } from 'react'

const POPULAR_COMPANIES = [
  { corp_name: '삼성전자', corp_code: '00126380', stock_code: '005930' },
  { corp_name: 'SK하이닉스', corp_code: '00164779', stock_code: '000660' },
  { corp_name: 'LG에너지솔루션', corp_code: '01596822', stock_code: '373220' },
  { corp_name: '현대자동차', corp_code: '00164742', stock_code: '005380' },
  { corp_name: '삼성바이오로직스', corp_code: '00740721', stock_code: '207940' },
  { corp_name: 'NAVER', corp_code: '00266961', stock_code: '035420' },
  { corp_name: '카카오', corp_code: '00918444', stock_code: '035720' },
  { corp_name: '포스코홀딩스', corp_code: '00164565', stock_code: '005490' },
]

export default function SearchCompany({ onSelect }) {
  const [query, setQuery] = useState('')
  const [corps, setCorps] = useState([])
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [focused, setFocused] = useState(false)
  const inputRef = useRef(null)

  useEffect(() => {
    fetch('/corpCode.json')
      .then(r => {
        if (!r.ok) throw new Error('corpCode.json 파일을 찾을 수 없습니다.')
        return r.json()
      })
      .then(data => {
        setCorps(data)
        setLoading(false)
      })
      .catch(err => {
        setLoadError(err.message)
        setLoading(false)
      })
  }, [])

  const search = useCallback((q) => {
    if (!q.trim() || corps.length === 0) {
      setResults([])
      return
    }
    const lower = q.toLowerCase().trim()
    const filtered = corps.filter(c =>
      c.corp_name.toLowerCase().includes(lower) ||
      (c.stock_code && c.stock_code.includes(lower))
    ).slice(0, 20)
    setResults(filtered)
  }, [corps])

  useEffect(() => {
    search(query)
  }, [query, search])

  const handleSelect = (corp) => {
    setQuery('')
    setResults([])
    onSelect(corp)
  }

  return (
    <div className="max-w-2xl mx-auto">
      {/* 히어로 섹션 */}
      <div className="text-center mb-10 pt-8">
        <div className="inline-flex items-center gap-2 bg-blue-50 text-blue-600 text-sm font-medium px-4 py-1.5 rounded-full mb-4">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
          </svg>
          OpenDart 기반 실시간 재무 분석
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-3">
          기업 재무를 쉽게<br />
          <span className="text-blue-600">이해해보세요</span>
        </h1>
        <p className="text-slate-500 text-base sm:text-lg">
          회사명을 검색하면 재무 데이터와 AI 분석을 바로 확인할 수 있어요
        </p>
      </div>

      {/* 검색창 */}
      <div className="relative mb-6">
        <div className={`relative flex items-center rounded-2xl border-2 bg-white shadow-sm transition-all duration-200 ${
          focused ? 'border-blue-500 shadow-blue-100 shadow-lg' : 'border-slate-200'
        }`}>
          <svg className="w-5 h-5 text-slate-400 ml-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 150)}
            placeholder={loading ? '기업 목록 로딩 중...' : '회사명 또는 종목코드 검색 (예: 삼성전자, 005930)'}
            disabled={loading || !!loadError}
            className="flex-1 px-4 py-4 bg-transparent text-slate-800 placeholder-slate-400 focus:outline-none text-base"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="mr-4 p-1 hover:bg-slate-100 rounded-full transition-colors"
            >
              <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* 검색 결과 드롭다운 */}
        {results.length > 0 && (
          <div className="absolute z-50 w-full mt-2 bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden">
            <ul className="max-h-72 overflow-y-auto divide-y divide-slate-50">
              {results.map(corp => (
                <li key={corp.corp_code}>
                  <button
                    onMouseDown={() => handleSelect(corp)}
                    className="w-full px-5 py-3.5 text-left hover:bg-blue-50 transition-colors flex items-center justify-between group"
                  >
                    <div>
                      <span className="font-semibold text-slate-800 group-hover:text-blue-700">
                        {corp.corp_name}
                      </span>
                      {corp.stock_code && (
                        <span className="ml-2 text-xs text-slate-400">{corp.stock_code}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {corp.stock_code ? (
                        <span className="badge bg-blue-50 text-blue-600">상장</span>
                      ) : (
                        <span className="badge bg-slate-100 text-slate-500">비상장</span>
                      )}
                      <svg className="w-4 h-4 text-slate-300 group-hover:text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
            <div className="px-5 py-2.5 bg-slate-50 text-xs text-slate-400 border-t border-slate-100">
              {results.length}개 결과 (최대 20개 표시)
            </div>
          </div>
        )}

        {/* 검색어 있는데 결과 없음 */}
        {query && results.length === 0 && !loading && !loadError && (
          <div className="absolute z-50 w-full mt-2 bg-white rounded-2xl shadow-xl border border-slate-100 p-8 text-center">
            <svg className="w-10 h-10 text-slate-300 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-slate-500 font-medium">"{query}"에 해당하는 기업이 없습니다.</p>
            <p className="text-slate-400 text-sm mt-1">다른 검색어를 입력해보세요.</p>
          </div>
        )}
      </div>

      {/* 에러 표시 */}
      {loadError && (
        <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-700 text-sm">
          <p className="font-semibold mb-1">기업 목록 로드 실패</p>
          <p>{loadError}</p>
          <p className="mt-2 text-amber-600">
            <code className="bg-amber-100 px-1.5 py-0.5 rounded font-mono text-xs">npm run fetch-corp</code> 명령을 실행하여 기업 목록을 생성해주세요.
          </p>
        </div>
      )}

      {/* 로딩 상태 */}
      {loading && (
        <div className="mb-6 flex items-center justify-center gap-3 text-slate-400 py-4">
          <div className="w-5 h-5 border-2 border-blue-300 border-t-blue-600 rounded-full animate-spin" />
          <span className="text-sm">기업 목록 로딩 중...</span>
        </div>
      )}

      {/* 인기 기업 목록 */}
      {!query && (
        <div className="mt-2">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
            주요 기업 바로 분석하기
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {POPULAR_COMPANIES.map(corp => (
              <button
                key={corp.corp_code}
                onClick={() => handleSelect(corp)}
                className="p-3 bg-white border border-slate-200 rounded-xl hover:border-blue-300 hover:bg-blue-50 hover:shadow-sm transition-all text-left group"
              >
                <p className="font-semibold text-slate-700 group-hover:text-blue-700 text-sm truncate">
                  {corp.corp_name}
                </p>
                <p className="text-xs text-slate-400 mt-0.5">{corp.stock_code}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 하단 안내 */}
      {!query && !loading && !loadError && corps.length > 0 && (
        <p className="text-center text-xs text-slate-400 mt-8">
          총 <span className="font-semibold text-slate-500">{corps.length.toLocaleString()}</span>개 기업 데이터 보유 ·
          데이터 출처: 금융감독원 전자공시시스템
        </p>
      )}
    </div>
  )
}
