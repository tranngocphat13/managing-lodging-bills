'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/hooks/useToast'
import { useLanguage } from '@/hooks/useLanguage'
import { RevenueChart } from '@/features/dashboard/components/RevenueChart'
import * as XLSX from 'xlsx'

const fmt = (n: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(n)

type MonthStat = {
  month: string
  label: string
  totalInvoices: number
  paid: number
  unpaid: number
  paidAmount: number
  unpaidAmount: number
  occupancyRate: number
}

export function ReportsPage() {
  const supabase = createClient()
  const { lang } = useLanguage()
  const { success } = useToast()
  const [stats, setStats] = useState<MonthStat[]>([])
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState(false)

  const fetchReports = useCallback(async () => {
    setLoading(true)

    // 12 months
    const months: string[] = []
    for (let i = 11; i >= 0; i--) {
      const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i)
      months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`)
    }

    const [{ data: invoices }, { data: rooms }] = await Promise.all([
      supabase.from('invoices').select('tong_tien, trang_thai, thang_nam').in('thang_nam', months),
      supabase.from('rooms').select('id, trang_thai'),
    ])

    const totalRooms = rooms?.length ?? 0

    const result: MonthStat[] = months.map(m => {
      const mi = (invoices ?? []).filter(i => i.thang_nam === m)
      const paidInvs = mi.filter(i => i.trang_thai === 'paid')
      const unpaidInvs = mi.filter(i => i.trang_thai === 'unpaid')
      const date = new Date(m)
      return {
        month: m,
        label: `Tháng ${date.getMonth() + 1}/${date.getFullYear()}`,
        totalInvoices: mi.length,
        paid: paidInvs.length,
        unpaid: unpaidInvs.length,
        paidAmount: paidInvs.reduce((s, i) => s + (i.tong_tien ?? 0), 0),
        unpaidAmount: unpaidInvs.reduce((s, i) => s + (i.tong_tien ?? 0), 0),
        occupancyRate: totalRooms > 0 ? Math.round((rooms?.filter(r => r.trang_thai === 'occupied').length ?? 0) / totalRooms * 100) : 0,
      }
    })

    setStats(result)
    setLoading(false)
  }, [supabase])

  useEffect(() => { fetchReports() }, [fetchReports])

  // ─── Export Excel ───────────────────────────────────────────────────
  const exportExcel = async () => {
    setExporting(true)
    try {
      const [{ data: rooms }, { data: tenants }, { data: invoices }, { data: payments }] = await Promise.all([
        supabase.from('rooms').select('*').order('ma_phong'),
        supabase.from('tenants').select('*, rooms(ma_phong, ten_phong)').order('ho_ten'),
        supabase.from('invoices').select('*, rooms(ma_phong)').order('thang_nam', { ascending: false }),
        supabase.from('payments').select('*, invoices(so_hoa_don)').order('ngay_thanh_toan', { ascending: false }),
      ])

      const wb = XLSX.utils.book_new()

      // Sheet 1: Rooms
      const roomSheet = XLSX.utils.json_to_sheet((rooms ?? []).map(r => ({
        'Mã phòng': r.ma_phong,
        'Tên phòng': r.ten_phong,
        'Giá thuê (đ)': r.gia_thue_mac_dinh,
        'Trạng thái': r.trang_thai === 'occupied' ? 'Đang thuê' : 'Còn trống',
        'Mô tả': r.mo_ta ?? '',
      })))
      XLSX.utils.book_append_sheet(wb, roomSheet, 'Danh sách phòng')

      // Sheet 2: Tenants
      const tenantSheet = XLSX.utils.json_to_sheet((tenants ?? []).map((t: { ho_ten: string; so_dien_thoai: string; rooms?: { ma_phong: string; ten_phong: string }; ngay_bat_dau: string; da_roi_di: boolean }) => ({
        'Họ tên': t.ho_ten,
        'SĐT': t.so_dien_thoai,
        'Phòng': t.rooms?.ma_phong ?? '',
        'Ngày bắt đầu': t.ngay_bat_dau,
        'Trạng thái': t.da_roi_di ? 'Đã rời đi' : 'Đang thuê',
      })))
      XLSX.utils.book_append_sheet(wb, tenantSheet, 'Khách thuê')

      // Sheet 3: Invoices
      const invSheet = XLSX.utils.json_to_sheet((invoices ?? []).map((i: { so_hoa_don: string; rooms?: { ma_phong: string }; thang_nam: string; tong_tien: number; trang_thai: string; ngay_thanh_toan: string | null }) => ({
        'Số HĐ': i.so_hoa_don,
        'Phòng': i.rooms?.ma_phong ?? '',
        'Tháng': i.thang_nam?.slice(0, 7),
        'Tổng tiền (đ)': i.tong_tien,
        'Trạng thái': i.trang_thai === 'paid' ? 'Đã thanh toán' : 'Chưa thanh toán',
        'Ngày thanh toán': i.ngay_thanh_toan ?? '',
      })))
      XLSX.utils.book_append_sheet(wb, invSheet, 'Hoá đơn')

      // Sheet 4: Monthly Summary
      const summarySheet = XLSX.utils.json_to_sheet(stats.map(s => ({
        'Tháng': s.label,
        'Tổng hoá đơn': s.totalInvoices,
        'Đã thu (đ)': s.paidAmount,
        'Chưa thu (đ)': s.unpaidAmount,
        'Tỉ lệ thu (%)': s.totalInvoices > 0 ? Math.round(s.paid / s.totalInvoices * 100) : 0,
      })))
      XLSX.utils.book_append_sheet(wb, summarySheet, 'Tổng hợp tháng')

      XLSX.writeFile(wb, `BaoCao_QuanLyTro_${new Date().toISOString().slice(0, 10)}.xlsx`)
      success('Xuất Excel thành công!', 'File đã được tải về máy của bạn.')
    } catch (e) {
      console.error(e)
    } finally {
      setExporting(false)
    }
  }

  const bestMonth = stats.reduce((best, s) => s.paidAmount > (best?.paidAmount ?? 0) ? s : best, stats[0])
  const totalPaid = stats.reduce((s, m) => s + m.paidAmount, 0)
  const totalPending = stats.reduce((s, m) => s + m.unpaidAmount, 0)

  return (
    <div className="p-6 lg:p-10 space-y-8 animate-fade-up">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h2 className="text-3xl font-black font-headline tracking-tight" style={{ color: 'var(--color-on-surface)' }}>{lang.reports.title}</h2>
          <p className="text-sm font-medium mt-1 opacity-70 flex items-center gap-2" style={{ color: 'var(--color-on-surface-variant)' }}>
             <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
               <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-pulse"></span>
               {lang.dashboard.last_12_months}
            </span>
            <span className="opacity-30">·</span>
            {lang.reports.desc}
          </p>
        </div>

        {/* Export button */}
        <button onClick={exportExcel} disabled={exporting || loading}
          className="btn-primary-gradient flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold disabled:opacity-60 disabled:transform-none"
          style={{ fontFamily: 'var(--font-headline)' }}>
          {exporting ? (
            <><svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg> Đang xuất...</>
          ) : (
            <><span className="material-symbols-outlined text-base">download</span> Xuất Excel</>
          )}
        </button>
      </div>

      {/* KPI summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        {[
          { label: 'Tổng đã thu (12 tháng)', value: fmt(totalPaid), icon: 'payments', accent: 'var(--color-secondary)' },
          { label: 'Tổng chưa thu', value: fmt(totalPending), icon: 'receipt_long', accent: 'var(--color-error)' },
          { label: 'Tháng tốt nhất', value: bestMonth ? `${bestMonth.label.replace('Tháng ', 'T')} — ${fmt(bestMonth.paidAmount)}` : '—', icon: 'emoji_events', accent: 'var(--color-primary)' },
        ].map(k => (
          <div key={k.label} className="card-editorial flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ backgroundColor: `color-mix(in srgb, ${k.accent} 15%, transparent)` }}>
              <span className="material-symbols-outlined text-[22px]" style={{ color: k.accent }}>{k.icon}</span>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider"
                style={{ color: 'var(--color-on-surface-variant)', fontFamily: 'var(--font-label)' }}>
                {k.label}
              </p>
              <p className="text-sm font-extrabold mt-0.5 truncate"
                style={{ fontFamily: 'var(--font-headline)', color: k.accent }}>
                {k.value}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Chart */}
      <RevenueChart />

      {/* Monthly table */}
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] mb-4"
          style={{ color: 'var(--color-on-surface-variant)', fontFamily: 'var(--font-label)', opacity: 0.7 }}>
          Chi tiết từng tháng
        </p>
        <div className="rounded-2xl overflow-hidden"
          style={{ boxShadow: '0 2px 16px color-mix(in srgb, var(--color-on-surface) 4%, transparent)' }}>
          <table className="w-full text-sm">
            <thead className="text-[11px] font-bold uppercase tracking-wider"
                   style={{ backgroundColor: 'var(--color-surface-container-low)', color: 'var(--color-on-surface-variant)' }}>
              <tr>
                {['Tháng', 'Tổng HD', 'Đã thu', 'Chưa thu', 'Doanh thu', 'Còn lại', 'Tỉ lệ thu'].map(h => (
                  <th key={h} className="px-4 py-3 text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [1,2,3,4,5].map(i => (
                  <tr key={i} style={{ borderTop: '1px solid var(--color-surface-container)' }}>
                    {[1,2,3,4,5,6,7].map(j => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-3 rounded skeleton-shimmer" style={{ width: j === 1 ? '8rem' : '4rem' }} />
                      </td>
                    ))}
                  </tr>
                ))
              ) : stats.slice().reverse().map(s => {
                const rate = s.totalInvoices > 0 ? Math.round(s.paid / s.totalInvoices * 100) : 0
                return (
                  <tr key={s.month} className="transition-colors"
                    style={{ borderTop: '1px solid var(--color-surface-container)', backgroundColor: 'var(--color-surface-container-lowest)' }}
                    onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--color-surface-container-low)')}
                    onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'var(--color-surface-container-lowest)')}>
                    <td className="px-4 py-3 font-semibold" style={{ fontFamily: 'var(--font-headline)', color: 'var(--color-on-surface)' }}>
                      {s.label}
                    </td>
                    <td className="px-4 py-3" style={{ color: 'var(--color-on-surface-variant)' }}>{s.totalInvoices}</td>
                    <td className="px-4 py-3 font-semibold" style={{ color: 'var(--color-secondary)' }}>{s.paid}</td>
                    <td className="px-4 py-3 font-semibold" style={{ color: 'var(--color-error)' }}>{s.unpaid}</td>
                    <td className="px-4 py-3 font-bold" style={{ color: 'var(--color-on-surface)' }}>{fmt(s.paidAmount)}</td>
                    <td className="px-4 py-3" style={{ color: 'var(--color-error)', opacity: s.unpaidAmount > 0 ? 1 : 0.35 }}>
                      {s.unpaidAmount > 0 ? fmt(s.unpaidAmount) : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--color-surface-container)' }}>
                          <div className="h-full rounded-full transition-all duration-700"
                            style={{ width: `${rate}%`, backgroundColor: rate >= 80 ? 'var(--color-secondary)' : rate >= 50 ? 'var(--color-primary)' : 'var(--color-error)' }} />
                        </div>
                        <span className="text-xs font-bold w-8 text-right" style={{ color: 'var(--color-on-surface)' }}>{rate}%</span>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
