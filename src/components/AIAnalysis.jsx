import { useState } from 'react'
import { analyzeFinancials } from '../utils/api'

/* ── 마크다운 파서 ── */
function parseStars(line) {
  // ★★★☆☆ 파싱
  const match = line.match(/([★☆]+)/)
  if (!match) return null
  const stars = match[1]
  const filled = (stars.match(/★/g) || []).length
  return filled
}

function StarRating({ count }) {
  return (
    <span className="text-lg leading-none">
      {[1,2,3,4,5].map(i => (
        <span key={i} className={i <= count ? 'text-amber-400' : 'text-slate-200'}>★</span>
      ))}
    </span>
  )
}

function renderInline(text) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g)
  return parts.map((part, i) => {
    const bold = part.match(/^\*\*(.+)\*\*$/)
    if (bold) return <strong key={i} className="font-semibold text-slate-900">{bold[1]}</strong>
    return part
  })
}

function AnalysisReport({ text, corpName, year }) {
  const lines = text.split('\n')
  const sections = []
  let current = null

  for (const raw of lines) {
    const line = raw.trim()
    if (!line) continue

    if (line.startsWith('## ')) {
      if (current) sections.push(current)
      current = { title: line.replace('## ', ''), lines: [] }
    } else if (current) {
      current.lines.push(line)
    } else {
      if (!sections.length) sections.push({ title: '__intro__', lines: [] })
      sections[0].lines.push(line)
    }
  }
  if (current) sections.push(current)

  return (
    <div className="space-y-4">
      {sections.map((sec, si) => {
        if (sec.title === '__intro__') return null

        /* 한줄 투자 의견 */
        if (sec.title.includes('한줄') || sec.title.includes('한 줄')) {
          const opinion = sec.lines.join(' ').replace(/[()（）]/g, '').trim()
          return (
            <div key={si} className="p-4 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl text-white">
              <p className="text-xs font-semibold uppercase tracking-widest opacity-75 mb-1">투자 의견 요약</p>
              <p className="text-base font-bold leading-snug">{opinion}</p>
            </div>
          )
        }

        /* 투자 매력도 — 별점 테이블 */
        if (sec.title.includes('매력도') || sec.title.includes('평가')) {
          const ratingLines = sec.lines.filter(l => l.includes('★') || l.includes('☆'))
          const others = sec.lines.filter(l => !l.includes('★') && !l.includes('☆') && l.trim())
          return (
            <div key={si} className="card p-5">
              <SectionHeader icon="📊" title={sec.title} />
              {ratingLines.length > 0 && (
                <div className="mt-3 space-y-2.5">
                  {ratingLines.map((l, i) => {
                    const count = parseStars(l)
                    const label = l.replace(/[★☆]/g, '').replace(/^[-•:]\s*/, '').split(':')[0].trim()
                    const desc = l.split(':')[1]?.replace(/[★☆]/g, '').trim() || ''
                    return (
                      <div key={i} className="flex items-center gap-3">
                        <span className="text-sm font-semibold text-slate-600 w-16 flex-shrink-0">{label}</span>
                        {count !== null && <StarRating count={count} />}
                        {desc && <span className="text-xs text-slate-400 flex-1">{desc}</span>}
                      </div>
                    )
                  })}
                </div>
              )}
              {others.map((l, i) => (
                <p key={i} className="text-sm text-slate-600 mt-2">{renderInline(l)}</p>
              ))}
            </div>
          )
        }

        /* 투자 시 주목할 점 — 긍정/위험 구분 */
        if (sec.title.includes('주목') || sec.title.includes('체크')) {
          const positive = sec.lines.filter(l => l.includes('✅') || l.toLowerCase().includes('긍정'))
          const negative = sec.lines.filter(l => l.includes('⚠️') || l.toLowerCase().includes('위험'))
          const posItems = sec.lines.filter(l => {
            const trimmed = l.replace(/^[-•]\s*/, '')
            return !l.includes('✅') && !l.includes('⚠️') &&
              !trimmed.toLowerCase().startsWith('긍정') && !trimmed.toLowerCase().startsWith('위험') &&
              sec.lines.indexOf(l) > sec.lines.findIndex(x => x.includes('✅') || x.toLowerCase().includes('긍정')) &&
              sec.lines.indexOf(l) < (sec.lines.findIndex(x => x.includes('⚠️') || x.toLowerCase().includes('위험')) === -1 ? 9999 : sec.lines.findIndex(x => x.includes('⚠️') || x.toLowerCase().includes('위험')))
          })
          const negItems = sec.lines.filter(l => {
            const idx = sec.lines.indexOf(l)
            const negStart = sec.lines.findIndex(x => x.includes('⚠️') || x.toLowerCase().includes('위험'))
            return negStart !== -1 && idx > negStart && !l.includes('⚠️') && !l.toLowerCase().includes('위험')
          })

          return (
            <div key={si} className="card p-5">
              <SectionHeader icon="🔍" title={sec.title} />
              <div className="mt-3 grid sm:grid-cols-2 gap-3">
                <div className="bg-emerald-50 rounded-xl p-4">
                  <p className="text-xs font-bold text-emerald-700 mb-2 flex items-center gap-1">
                    <span>✅</span> 긍정 신호
                  </p>
                  <ul className="space-y-1.5">
                    {sec.lines
                      .filter(l => l.replace(/^[-•✅⚠️]\s*/, '').trim() &&
                        (l.includes('✅') || (
                          !l.includes('⚠️') &&
                          !l.toLowerCase().includes('위험') &&
                          !l.toLowerCase().includes('긍정 신호') &&
                          sec.lines.indexOf(l) > sec.lines.findIndex(x => x.includes('✅') || x.toLowerCase().includes('긍정')) &&
                          sec.lines.indexOf(l) < (sec.lines.findIndex(x => x.includes('⚠️') || x.toLowerCase().includes('위험')) === -1
                            ? 9999
                            : sec.lines.findIndex(x => x.includes('⚠️') || x.toLowerCase().includes('위험')))
                        ))
                      )
                      .map((l, i) => (
                        <li key={i} className="text-sm text-emerald-800 flex gap-1.5">
                          <span className="flex-shrink-0 mt-0.5">•</span>
                          <span>{l.replace(/^[-•✅]\s*/, '').trim()}</span>
                        </li>
                      ))}
                  </ul>
                </div>
                <div className="bg-amber-50 rounded-xl p-4">
                  <p className="text-xs font-bold text-amber-700 mb-2 flex items-center gap-1">
                    <span>⚠️</span> 위험 요소
                  </p>
                  <ul className="space-y-1.5">
                    {sec.lines
                      .filter(l => {
                        const idx = sec.lines.indexOf(l)
                        const negStart = sec.lines.findIndex(x => x.includes('⚠️') || x.toLowerCase().includes('위험 요소'))
                        return negStart !== -1 && idx > negStart &&
                          l.replace(/^[-•⚠️]\s*/, '').trim() &&
                          !l.toLowerCase().includes('위험 요소')
                      })
                      .map((l, i) => (
                        <li key={i} className="text-sm text-amber-800 flex gap-1.5">
                          <span className="flex-shrink-0 mt-0.5">•</span>
                          <span>{l.replace(/^[-•⚠️]\s*/, '').trim()}</span>
                        </li>
                      ))}
                  </ul>
                </div>
              </div>
            </div>
          )
        }

        /* 투자자 결론 */
        if (sec.title.includes('결론')) {
          return (
            <div key={si} className="card p-5 border-2 border-blue-100 bg-blue-50/40">
              <SectionHeader icon="💡" title={sec.title} accent="blue" />
              <div className="mt-3 space-y-2">
                {sec.lines.map((l, i) => (
                  <p key={i} className={`text-sm leading-relaxed ${
                    i === sec.lines.length - 1 && l.includes('면책')
                      ? 'text-xs text-slate-400 mt-3 pt-3 border-t border-slate-200'
                      : 'text-slate-700'
                  }`}>
                    {renderInline(l)}
                  </p>
                ))}
              </div>
            </div>
          )
        }

        /* 기본 섹션 */
        const iconMap = {
          '성장': '📈', '수익': '💰', '안전': '🛡️', '안정': '🛡️',
        }
        const icon = Object.entries(iconMap).find(([k]) => sec.title.includes(k))?.[1] || '📋'

        return (
          <div key={si} className="card p-5">
            <SectionHeader icon={icon} title={sec.title} />
            <div className="mt-3 space-y-2">
              {sec.lines.map((l, i) => {
                const isBullet = l.startsWith('- ') || l.startsWith('• ') || l.startsWith('* ')
                if (isBullet) {
                  return (
                    <div key={i} className="flex gap-2 text-sm text-slate-700">
                      <span className="text-blue-400 flex-shrink-0 mt-0.5">•</span>
                      <span>{renderInline(l.replace(/^[-•*]\s+/, ''))}</span>
                    </div>
                  )
                }
                return (
                  <p key={i} className="text-sm text-slate-700 leading-relaxed">
                    {renderInline(l)}
                  </p>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function SectionHeader({ icon, title, accent }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-lg">{icon}</span>
      <h3 className={`font-bold text-sm ${accent === 'blue' ? 'text-blue-800' : 'text-slate-800'}`}>
        {title}
      </h3>
    </div>
  )
}

/* ── 분석 시작 버튼 배너 ── */
function AnalysisCTA({ corpName, year, onStart }) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 via-purple-600 to-violet-700 p-6 sm:p-8">
      {/* 배경 장식 */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute -top-8 -right-8 w-40 h-40 bg-white rounded-full" />
        <div className="absolute -bottom-12 -left-6 w-56 h-56 bg-white rounded-full" />
      </div>

      <div className="relative flex flex-col sm:flex-row items-start sm:items-center gap-5">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-2xl">🤖</span>
            <span className="text-xs font-bold uppercase tracking-widest text-white/70">Powered by Gemini AI</span>
          </div>
          <h3 className="text-xl font-bold text-white mb-1">
            {corpName} {year}년 투자 분석 리포트
          </h3>
          <p className="text-sm text-white/70 leading-relaxed">
            재무 데이터를 바탕으로 성장성 · 수익성 · 안전성을 평가하고<br className="hidden sm:block" />
            투자자 관점의 핵심 포인트를 쉽게 정리해드립니다.
          </p>
        </div>
        <button
          onClick={onStart}
          className="flex-shrink-0 flex items-center gap-2.5 px-6 py-3.5 bg-white text-indigo-700 font-bold rounded-2xl hover:bg-indigo-50 active:scale-95 transition-all duration-150 shadow-lg shadow-black/20 text-sm whitespace-nowrap"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5}
              d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          AI 분석 시작
        </button>
      </div>
    </div>
  )
}

/* ── 메인 컴포넌트 ── */
export default function AIAnalysis({ corpName, year, reportType, financialData }) {
  const [analysis, setAnalysis] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [model, setModel] = useState(null)

  const handleAnalyze = async () => {
    setLoading(true)
    setError(null)
    setAnalysis(null)

    try {
      const result = await analyzeFinancials(corpName, year, reportType, financialData)
      setAnalysis(result.analysis)
      setModel(result.model)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  /* 분석 전: CTA 배너만 표시 */
  if (!analysis && !loading && !error) {
    return <AnalysisCTA corpName={corpName} year={year} onStart={handleAnalyze} />
  }

  /* 로딩 */
  if (loading) {
    return (
      <div className="rounded-2xl bg-gradient-to-br from-indigo-600 via-purple-600 to-violet-700 p-8 flex flex-col items-center gap-5 text-white">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-white/20 border-t-white rounded-full animate-spin" />
          <div className="absolute inset-0 flex items-center justify-center text-2xl">🤖</div>
        </div>
        <div className="text-center">
          <p className="font-bold text-lg mb-1">AI가 투자 리포트를 작성 중입니다</p>
          <p className="text-sm text-white/70">
            {corpName}의 재무 데이터를 분석하고<br />투자자 관점에서 정리하는 중이에요...
          </p>
        </div>
        <div className="flex gap-1.5">
          {[0,1,2].map(i => (
            <div key={i} className="w-2 h-2 bg-white/60 rounded-full animate-bounce"
              style={{ animationDelay: `${i * 0.15}s` }} />
          ))}
        </div>
      </div>
    )
  }

  /* 에러 */
  if (error) {
    return (
      <div className="card border-red-100 bg-red-50/50">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center flex-shrink-0 text-xl">⚠️</div>
          <div className="flex-1">
            <p className="font-semibold text-red-700 mb-1">AI 분석 실패</p>
            <p className="text-sm text-red-600 mb-3">{error}</p>
            <button
              onClick={handleAnalyze}
              className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white text-sm font-semibold rounded-xl hover:bg-red-700 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              다시 시도
            </button>
          </div>
        </div>
      </div>
    )
  }

  /* 결과 표시 */
  return (
    <div className="space-y-4">
      {/* 리포트 헤더 */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-xl">📋</span>
          <div>
            <h2 className="font-bold text-slate-900 text-base">AI 투자 분석 리포트</h2>
            <p className="text-xs text-slate-400">{corpName} · {year}년 · {model && <span className="text-violet-500">{model}</span>}</p>
          </div>
        </div>
        <button
          onClick={handleAnalyze}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-500 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          재분석
        </button>
      </div>

      <AnalysisReport text={analysis} corpName={corpName} year={year} />
    </div>
  )
}
