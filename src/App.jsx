import { useState } from 'react'
import SearchCompany from './components/SearchCompany'
import FinancialDashboard from './components/FinancialDashboard'

export default function App() {
  const [selectedCompany, setSelectedCompany] = useState(null)

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-50">
      {/* 헤더 */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-slate-100 sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <button
            onClick={() => setSelectedCompany(null)}
            className="flex items-center gap-2.5 hover:opacity-80 transition-opacity"
          >
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                />
              </svg>
            </div>
            <span className="text-lg font-bold text-slate-800">재무 인사이트</span>
          </button>

          {selectedCompany && (
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <span className="hidden sm:inline">분석 중:</span>
              <span className="font-semibold text-blue-600">{selectedCompany.corp_name}</span>
              <button
                onClick={() => setSelectedCompany(null)}
                className="ml-2 p-1.5 hover:bg-slate-100 rounded-lg transition-colors"
                title="검색으로 돌아가기"
              >
                <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* 메인 콘텐츠 */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {!selectedCompany ? (
          <SearchCompany onSelect={setSelectedCompany} />
        ) : (
          <FinancialDashboard company={selectedCompany} />
        )}
      </main>

      {/* 푸터 */}
      <footer className="mt-16 border-t border-slate-100 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <p>재무 데이터 출처: <a href="https://opendart.fss.or.kr" target="_blank" rel="noopener noreferrer" className="hover:text-blue-500 underline">금융감독원 전자공시시스템 (OpenDart)</a></p>
          <p>AI 분석: Google Gemini · 참고용 정보로 투자 결정에 사용하지 마세요.</p>
        </div>
      </footer>
    </div>
  )
}
