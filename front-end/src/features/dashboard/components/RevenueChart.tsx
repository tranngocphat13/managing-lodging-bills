'use client'

import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, BarChart, Bar,
} from 'recharts'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'

type MonthData = {
  month: string
  label: string
  paid: number
  unpaid: number
  total: number
}

const fmt = (n: number) =>
  new Intl.NumberFormat('vi-VN', { notation: 'compact', compactDisplay: 'short' }).format(n)

const fmtFull = (n: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(n)

// Custom tooltip
function CustomTooltip({ active, payload, label }: {active?: boolean, payload?: {name: string, value: number, color: string}[], label?: string}) {
  if (!active || !payload?.length) return null
  return (
    <div style={{
      backgroundColor: 'var(--color-surface-container-lowest)',
      border: '1px solid color-mix(in srgb, var(--color-outline-variant) 30%, transparent)',
      borderRadius: '0.875rem',
      padding: '0.875rem 1.125rem',
      boxShadow: '0 8px 32px color-mix(in srgb, var(--color-on-surface) 10%, transparent)',
      fontFamily: 'var(--font-body)',
    }}>
      <p style={{ fontWeight: 700, fontSize: '0.8125rem', color: 'var(--color-on-surface)', marginBottom: '0.5rem', fontFamily: 'var(--font-headline)' }}>
        {label}
      </p>
      {payload.map(p => (
        <div key={p.name} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: p.color, flexShrink: 0 }} />
          <span style={{ fontSize: '0.75rem', color: 'var(--color-on-surface-variant)' }}>{p.name}:</span>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-on-surface)' }}>{fmtFull(p.value)}</span>
        </div>
      ))}
    </div>
  )
}

export function RevenueChart() {
  const supabase = createClient()
  const [data, setData] = useState<MonthData[]>([])
  const [loading, setLoading] = useState(true)
  const [chartType, setChartType] = useState<'area' | 'bar'>('area')

  useEffect(() => {
    const fetch = async () => {
      // Get last 12 months
      const months: string[] = []
      for (let i = 11; i >= 0; i--) {
        const d = new Date()
        d.setDate(1)
        d.setMonth(d.getMonth() - i)
        months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`)
      }

      const { data: invoices } = await supabase
        .from('invoices')
        .select('tong_tien, trang_thai, thang_nam')
        .in('thang_nam', months)

      const result: MonthData[] = months.map(m => {
        const monthInvoices = (invoices ?? []).filter(i => i.thang_nam === m)
        const paid = monthInvoices.filter(i => i.trang_thai === 'paid').reduce((s, i) => s + (i.tong_tien ?? 0), 0)
        const unpaid = monthInvoices.filter(i => i.trang_thai === 'unpaid').reduce((s, i) => s + (i.tong_tien ?? 0), 0)
        const date = new Date(m)
        return {
          month: m,
          label: `T${date.getMonth() + 1}/${String(date.getFullYear()).slice(2)}`,
          paid,
          unpaid,
          total: paid + unpaid,
        }
      })

      setData(result)
      setLoading(false)
    }
    fetch()
  }, [supabase])

  const totalPaid = data.reduce((s, d) => s + d.paid, 0)
  const totalPending = data.reduce((s, d) => s + d.unpaid, 0)
  const bestMonth = data.reduce((best, d) => d.paid > (best?.paid ?? 0) ? d : best, data[0])

  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])

  if (loading || !mounted) {
    return (
      <div className="card-editorial" style={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="w-8 h-8 rounded-full border-4 border-t-transparent animate-spin"
          style={{ borderColor: `var(--color-primary-fixed) var(--color-primary-fixed) var(--color-primary-fixed) transparent` }} />
      </div>
    )
  }

  return (
    <div className="card-editorial space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em]"
            style={{ color: 'var(--color-primary)', fontFamily: 'var(--font-label)' }}>
            12 tháng gần nhất
          </p>
          <h3 className="text-xl font-extrabold mt-0.5"
            style={{ fontFamily: 'var(--font-headline)', color: 'var(--color-on-surface)' }}>
            Biểu đồ doanh thu
          </h3>
        </div>

        {/* Chart type toggle */}
        <div className="flex rounded-xl overflow-hidden"
          style={{ backgroundColor: 'var(--color-surface-container-low)', padding: '3px', gap: '2px' }}>
          {(['area', 'bar'] as const).map(type => (
            <button key={type} onClick={() => setChartType(type)}
              className="px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-200"
              style={{
                fontFamily: 'var(--font-headline)',
                backgroundColor: chartType === type ? 'var(--color-surface-container-lowest)' : 'transparent',
                color: chartType === type ? 'var(--color-primary)' : 'var(--color-on-surface-variant)',
                boxShadow: chartType === type ? '0 1px 4px color-mix(in srgb, var(--color-on-surface) 8%, transparent)' : 'none',
              }}>
              {type === 'area' ? 'Đường' : 'Cột'}
            </button>
          ))}
        </div>
      </div>

      {/* KPI mini row */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Đã thu (12 tháng)', value: fmtFull(totalPaid), accent: 'var(--color-secondary)' },
          { label: 'Chưa thu', value: fmtFull(totalPending), accent: 'var(--color-error)' },
          { label: 'Tháng tốt nhất', value: bestMonth ? `${bestMonth.label} — ${fmtFull(bestMonth.paid)}` : '—', accent: 'var(--color-primary)' },
        ].map(k => (
          <div key={k.label}>
            <p className="text-[10px] font-semibold uppercase tracking-wider"
              style={{ color: 'var(--color-on-surface-variant)', fontFamily: 'var(--font-label)' }}>
              {k.label}
            </p>
            <p className="text-sm font-extrabold mt-0.5 truncate"
              style={{ fontFamily: 'var(--font-headline)', color: k.accent }}>
              {k.value}
            </p>
          </div>
        ))}
      </div>

      {/* Chart */}
      <div style={{ height: 260, width: '100%', minWidth: 0, minHeight: 0, overflow: 'hidden', position: 'relative' }}>
        <ResponsiveContainer width="99%" height="100%" minWidth={0} minHeight={0} debounce={1}>
          {chartType === 'area' ? (
            <AreaChart data={data} margin={{ top: 5, right: 10, left: 10, bottom: 0 }}>
              <defs>
                <linearGradient id="gradPaid" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-secondary)" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="var(--color-secondary)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradUnpaid" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-error)" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="var(--color-error)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-outline-variant)" opacity={0.3} vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--color-on-surface-variant)', fontFamily: 'var(--font-body)' }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={fmt} tick={{ fontSize: 11, fill: 'var(--color-on-surface-variant)', fontFamily: 'var(--font-body)' }} axisLine={false} tickLine={false} width={55} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 12, fontFamily: 'var(--font-body)', paddingTop: 8 }} />
              <Area type="monotone" dataKey="paid" name="Đã thu" stroke="var(--color-secondary)" strokeWidth={2.5} fill="url(#gradPaid)" dot={false} activeDot={{ r: 5, fill: 'var(--color-secondary)' }} />
              <Area type="monotone" dataKey="unpaid" name="Chưa thu" stroke="var(--color-error)" strokeWidth={2} strokeDasharray="5 3" fill="url(#gradUnpaid)" dot={false} activeDot={{ r: 5, fill: 'var(--color-error)' }} />
            </AreaChart>
          ) : (
            <BarChart data={data} margin={{ top: 5, right: 10, left: 10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-outline-variant)" opacity={0.3} vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--color-on-surface-variant)', fontFamily: 'var(--font-body)' }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={fmt} tick={{ fontSize: 11, fill: 'var(--color-on-surface-variant)', fontFamily: 'var(--font-body)' }} axisLine={false} tickLine={false} width={55} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 12, fontFamily: 'var(--font-body)', paddingTop: 8 }} />
              <Bar dataKey="paid" name="Đã thu" fill="var(--color-secondary)" radius={[6, 6, 0, 0]} maxBarSize={32} />
              <Bar dataKey="unpaid" name="Chưa thu" fill="var(--color-error)" radius={[6, 6, 0, 0]} maxBarSize={32} fillOpacity={0.7} />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  )
}
