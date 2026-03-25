import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, Cell, PieChart, Pie,
  RadarChart, Radar, PolarGrid, PolarAngleAxis,
} from 'recharts'
import { amountToUk, formatAmount } from '../utils/api'

const COLORS = {
  asset: '#3b82f6',
  liability: '#f43f5e',
  equity: '#10b981',
  revenue: '#6366f1',
  operatingProfit: '#f59e0b',
  netIncome: '#14b8a6',
  current: '#3b82f6',
  prev: '#93c5fd',
  prevPrev: '#dbeafe',
}

function ukFormatter(value) {
  if (value === 0) return '0'
  if (Math.abs(value) >= 10000) return `${(value / 10000).toFixed(0)}조`
  return `${value.toLocaleString()}억`
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white/95 backdrop-blur shadow-xl rounded-xl border border-slate-100 p-3 text-sm min-w-[160px]">
      <p className="font-bold text-slate-700 mb-2">{label}</p>
      {payload.map((entry, i) => (
        <div key={i} className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: entry.color }} />
            <span className="text-slate-500">{entry.name}</span>
          </div>
          <span className="font-semibold text-slate-800">{ukFormatter(entry.value)}</span>
        </div>
      ))}
    </div>
  )
}

function SectionTitle({ children, sub }) {
  return (
    <div className="mb-4">
      <h3 className="text-base font-bold text-slate-800">{children}</h3>
      {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
    </div>
  )
}

/** 재무상태표 — 자산/부채/자본 비교 막대차트 */
function BalanceSheetChart({ data }) {
  const items = [
    { key: '자산총계', label: '자산', color: COLORS.asset },
    { key: '부채총계', label: '부채', color: COLORS.liability },
    { key: '자본총계', label: '자본', color: COLORS.equity },
  ]

  const bsData = data.filter(d => d.sj_div === 'BS')

  const chartData = items.map(item => {
    const row = bsData.find(d => d.account_nm === item.key)
    if (!row) return null
    return {
      name: item.label,
      당기: amountToUk(row.thstrm_amount),
      전기: amountToUk(row.frmtrm_amount),
      전전기: amountToUk(row.bfefrmtrm_amount),
      color: item.color,
    }
  }).filter(Boolean)

  if (chartData.length === 0) return <p className="text-slate-400 text-sm py-8 text-center">재무상태표 데이터가 없습니다.</p>

  const bsRow = bsData.find(d => d.account_nm === '자산총계')
  const thstrm = bsRow?.thstrm_nm || '당기'
  const frmtrm = bsRow?.frmtrm_nm || '전기'
  const bfefrmtrm = bsRow?.bfefrmtrm_nm

  return (
    <div>
      <SectionTitle sub="단위: 억원">재무상태표 — 자산 · 부채 · 자본</SectionTitle>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={chartData} barGap={4} barCategoryGap="30%">
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 13, fontWeight: 600 }} axisLine={false} tickLine={false} />
          <YAxis tickFormatter={ukFormatter} tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} width={60} />
          <Tooltip content={<CustomTooltip />} />
          <Legend formatter={v => <span style={{ fontSize: 12, color: '#64748b' }}>{v}</span>} />
          <Bar dataKey="당기" name={thstrm} radius={[4, 4, 0, 0]}>
            {chartData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
          </Bar>
          <Bar dataKey="전기" name={frmtrm} radius={[4, 4, 0, 0]}>
            {chartData.map((entry, i) => <Cell key={i} fill={entry.color} opacity={0.55} />)}
          </Bar>
          {bfefrmtrm && (
            <Bar dataKey="전전기" name={bfefrmtrm} radius={[4, 4, 0, 0]}>
              {chartData.map((entry, i) => <Cell key={i} fill={entry.color} opacity={0.25} />)}
            </Bar>
          )}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

/** 손익계산서 — 매출/영업이익/순이익 추세 */
function IncomeStatementChart({ data }) {
  const isData = data.filter(d => d.sj_div === 'IS')
  const isRow = isData.find(d => d.account_nm === '매출액')
  if (!isRow) return <p className="text-slate-400 text-sm py-8 text-center">손익계산서 데이터가 없습니다.</p>

  const hasPrevPrev = isRow.bfefrmtrm_amount && isRow.bfefrmtrm_nm

  const periods = [
    ...(hasPrevPrev ? [{ key: 'bfefrmtrm', label: isRow.bfefrmtrm_nm }] : []),
    { key: 'frmtrm', label: isRow.frmtrm_nm },
    { key: 'thstrm', label: isRow.thstrm_nm },
  ]

  const accounts = [
    { name: '매출액', amtKey: 'amount', color: COLORS.revenue },
    { name: '영업이익', amtKey: 'amount', color: COLORS.operatingProfit },
    { name: '당기순이익(손실)', amtKey: 'amount', color: COLORS.netIncome },
  ]

  const chartData = periods.map(period => {
    const obj = { period: period.label }
    accounts.forEach(acc => {
      const row = isData.find(d => d.account_nm === acc.name)
      if (!row) return
      if (period.key === 'thstrm') obj[acc.name] = amountToUk(row.thstrm_amount)
      else if (period.key === 'frmtrm') obj[acc.name] = amountToUk(row.frmtrm_amount)
      else obj[acc.name] = amountToUk(row.bfefrmtrm_amount)
    })
    return obj
  })

  const accountColors = {
    '매출액': COLORS.revenue,
    '영업이익': COLORS.operatingProfit,
    '당기순이익(손실)': COLORS.netIncome,
  }

  return (
    <div>
      <SectionTitle sub="단위: 억원">손익계산서 — 매출 · 이익 추이</SectionTitle>
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis
            dataKey="period"
            tick={{ fill: '#64748b', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={v => v?.replace(/제\s*\d+\s*기\s*/, '') || v}
          />
          <YAxis tickFormatter={ukFormatter} tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} width={60} />
          <Tooltip content={<CustomTooltip />} />
          <Legend formatter={v => <span style={{ fontSize: 12, color: '#64748b' }}>{v}</span>} />
          {Object.keys(accountColors).map(name => (
            <Line
              key={name}
              type="monotone"
              dataKey={name}
              stroke={accountColors[name]}
              strokeWidth={2.5}
              dot={{ r: 5, strokeWidth: 2, fill: 'white', stroke: accountColors[name] }}
              activeDot={{ r: 7 }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

/** 수익성 지표 — 영업이익률 / 순이익률 */
function ProfitabilityChart({ data }) {
  const isData = data.filter(d => d.sj_div === 'IS')

  const revenue = isData.find(d => d.account_nm === '매출액')
  const operating = isData.find(d => d.account_nm === '영업이익')
  const net = isData.find(d => d.account_nm === '당기순이익(손실)')

  if (!revenue || !operating || !net) return null

  const calcRate = (a, b) => {
    const av = parseInt(a?.replace(/,/g, '') || '0', 10)
    const bv = parseInt(b?.replace(/,/g, '') || '0', 10)
    if (!bv) return 0
    return Math.round((av / bv) * 1000) / 10
  }

  const periods = [
    { label: revenue.bfefrmtrm_nm, opRate: calcRate(operating.bfefrmtrm_amount, revenue.bfefrmtrm_amount), netRate: calcRate(net.bfefrmtrm_amount, revenue.bfefrmtrm_amount) },
    { label: revenue.frmtrm_nm, opRate: calcRate(operating.frmtrm_amount, revenue.frmtrm_amount), netRate: calcRate(net.frmtrm_amount, revenue.frmtrm_amount) },
    { label: revenue.thstrm_nm, opRate: calcRate(operating.thstrm_amount, revenue.thstrm_amount), netRate: calcRate(net.thstrm_amount, revenue.thstrm_amount) },
  ].filter(p => p.label)

  return (
    <div>
      <SectionTitle sub="단위: %">수익성 지표 — 영업이익률 · 순이익률</SectionTitle>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={periods} barGap={4} barCategoryGap="35%">
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis
            dataKey="label"
            tick={{ fill: '#64748b', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={v => v?.replace(/제\s*\d+\s*기\s*/, '') || v}
          />
          <YAxis
            tickFormatter={v => `${v}%`}
            tick={{ fill: '#94a3b8', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={48}
          />
          <Tooltip
            formatter={(v, name) => [`${v}%`, name]}
            contentStyle={{ borderRadius: '12px', border: '1px solid #f1f5f9', fontSize: 13 }}
          />
          <Legend formatter={v => <span style={{ fontSize: 12, color: '#64748b' }}>{v}</span>} />
          <Bar dataKey="opRate" name="영업이익률" fill={COLORS.operatingProfit} radius={[4, 4, 0, 0]} />
          <Bar dataKey="netRate" name="순이익률" fill={COLORS.netIncome} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

/** 자산 구성 — 유동/비유동 파이차트 */
function AssetCompositionChart({ data }) {
  const bsData = data.filter(d => d.sj_div === 'BS')
  const current = bsData.find(d => d.account_nm === '유동자산')
  const nonCurrent = bsData.find(d => d.account_nm === '비유동자산')
  if (!current || !nonCurrent) return null

  const cv = amountToUk(current.thstrm_amount)
  const nv = amountToUk(nonCurrent.thstrm_amount)
  const total = cv + nv
  if (!total) return null

  const pieData = [
    { name: '유동자산', value: cv, color: COLORS.asset },
    { name: '비유동자산', value: nv, color: '#93c5fd' },
  ]

  return (
    <div>
      <SectionTitle sub={`당기 기준 · 총 ${ukFormatter(total)}`}>자산 구성</SectionTitle>
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie
            data={pieData}
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={85}
            paddingAngle={3}
            dataKey="value"
            label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
            labelLine={false}
          >
            {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
          </Pie>
          <Tooltip formatter={(v) => ukFormatter(v)} contentStyle={{ borderRadius: '12px', border: '1px solid #f1f5f9', fontSize: 13 }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  )
}

/** 부채비율 / 자기자본비율 요약 카드 */
function FinancialRatioCards({ data }) {
  const bsData = data.filter(d => d.sj_div === 'BS')
  const asset = bsData.find(d => d.account_nm === '자산총계')
  const liability = bsData.find(d => d.account_nm === '부채총계')
  const equity = bsData.find(d => d.account_nm === '자본총계')
  if (!asset || !liability || !equity) return null

  const av = parseInt(asset.thstrm_amount?.replace(/,/g, '') || '0', 10)
  const lv = parseInt(liability.thstrm_amount?.replace(/,/g, '') || '0', 10)
  const ev = parseInt(equity.thstrm_amount?.replace(/,/g, '') || '0', 10)

  const debtRatio = ev ? Math.round((lv / ev) * 100) : 0
  const equityRatio = av ? Math.round((ev / av) * 100) : 0

  const getRatingColor = (ratio) => {
    if (ratio <= 100) return 'text-emerald-600 bg-emerald-50'
    if (ratio <= 200) return 'text-amber-600 bg-amber-50'
    return 'text-red-500 bg-red-50'
  }

  const cards = [
    {
      label: '부채비율',
      value: `${debtRatio}%`,
      sub: '부채 ÷ 자본',
      desc: debtRatio <= 100 ? '안전한 수준' : debtRatio <= 200 ? '주의 필요' : '위험 수준',
      colorClass: getRatingColor(debtRatio),
    },
    {
      label: '자기자본비율',
      value: `${equityRatio}%`,
      sub: '자본 ÷ 자산',
      desc: equityRatio >= 50 ? '안정적' : equityRatio >= 30 ? '보통' : '취약',
      colorClass: equityRatio >= 50 ? 'text-emerald-600 bg-emerald-50' : equityRatio >= 30 ? 'text-amber-600 bg-amber-50' : 'text-red-500 bg-red-50',
    },
    {
      label: '총자산',
      value: formatAmount(asset.thstrm_amount),
      sub: '당기 기준',
      desc: '기업 전체 규모',
      colorClass: 'text-blue-600 bg-blue-50',
    },
    {
      label: '자기자본',
      value: formatAmount(equity.thstrm_amount),
      sub: '당기 기준',
      desc: '주주 몫의 자산',
      colorClass: 'text-violet-600 bg-violet-50',
    },
  ]

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {cards.map((card, i) => (
        <div key={i} className="card p-4">
          <p className="text-xs font-medium text-slate-500 mb-1">{card.label}</p>
          <p className={`text-xl font-bold mb-1 ${card.colorClass.split(' ')[0]}`}>{card.value}</p>
          <span className={`badge text-xs ${card.colorClass}`}>{card.desc}</span>
          <p className="text-xs text-slate-400 mt-1.5">{card.sub}</p>
        </div>
      ))}
    </div>
  )
}

export default function FinancialCharts({ data, fsType }) {
  const filtered = data.filter(d => d.fs_div === fsType)
  if (filtered.length === 0) {
    return (
      <div className="text-center py-12 text-slate-400">
        <svg className="w-12 h-12 mx-auto mb-3 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        <p>{fsType === 'CFS' ? '연결재무제표' : '개별재무제표'} 데이터가 없습니다.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 주요 지표 카드 */}
      <FinancialRatioCards data={filtered} />

      {/* 차트 2열 그리드 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <BalanceSheetChart data={filtered} />
        </div>
        <div className="card">
          <IncomeStatementChart data={filtered} />
        </div>
        <div className="card">
          <ProfitabilityChart data={filtered} />
        </div>
        <div className="card">
          <AssetCompositionChart data={filtered} />
        </div>
      </div>
    </div>
  )
}
