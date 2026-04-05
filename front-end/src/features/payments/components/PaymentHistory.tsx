'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { SkeletonTableRow } from '@/components/ui/skeleton'
import { useLanguage } from '@/hooks/useLanguage'

type Payment = {
  id: string
  invoice_id: string
  amount: number
  payment_method: string
  ngay_thanh_toan: string
  ghi_chu: string | null
  invoices?: {
    so_hoa_don: string
    rooms?: { ma_phong: string }
  }
}

const fmt = (n: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(n)

export function PaymentHistory() {
  const supabase = createClient()
  const { lang } = useLanguage()
  const [payments, setPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  const fetchPayments = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('payments')
      .select('*, invoices(so_hoa_don, rooms(ma_phong))')
      .order('ngay_thanh_toan', { ascending: false })
    
    setPayments(data ?? [])
    setLoading(false)
  }, [supabase])

  useEffect(() => { fetchPayments() }, [fetchPayments])

  const filtered = payments.filter(p => 
    p.invoices?.so_hoa_don.toLowerCase().includes(search.toLowerCase()) ||
    (p.invoices?.rooms?.ma_phong ?? '').toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="p-4 lg:p-8 space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black font-headline tracking-tight" style={{ color: 'var(--color-on-surface)' }}>{lang.sidebar.payments}</h2>
          <p className="text-sm font-medium mt-1 opacity-70 flex items-center gap-2" style={{ color: 'var(--color-on-surface-variant)' }}>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
               <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
               {payments.length} {lang.sidebar.payments}
            </span>
            <span className="opacity-30">·</span>
            {lang.payments.desc}
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-xl" style={{ color: 'var(--color-on-surface-variant)' }}>search</span>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Tìm theo số HĐ, mã phòng..."
          className="w-full pl-10 pr-4 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400/30 transition-all font-medium"
          style={{
            backgroundColor: 'var(--color-surface-container-lowest)',
            borderColor: 'var(--color-outline-variant)',
            color: 'var(--color-on-surface)'
          }}
        />
      </div>

      {/* Content */}
      <div className="rounded-2xl border border-ghost shadow-ambient overflow-hidden"
           style={{ backgroundColor: 'var(--color-surface-container-lowest)' }}>
        <table className="w-full text-sm">
          <thead className="text-xs uppercase tracking-wider"
                 style={{ backgroundColor: 'var(--color-surface-container-low)', color: 'var(--color-on-surface-variant)' }}>
            <tr>
              <th className="px-4 py-4 text-left">{lang.payments.date}</th>
              <th className="px-4 py-4 text-left">{lang.invoices.id}</th>
              <th className="px-4 py-4 text-left">{lang.shared.room}</th>
              <th className="px-4 py-4 text-right">{lang.payments.amount}</th>
              <th className="px-4 py-4 text-center">{lang.payments.method}</th>
              <th className="px-4 py-4 text-left hidden md:table-cell">{lang.shared.description}</th>
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: 'var(--color-outline-variant)' }}>
            {loading ? (
              [1,2,3,4,5].map(i => <SkeletonTableRow key={i} cols={6} />)
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-16 text-center text-slate-400 italic">
                  Chưa có giao dịch thanh toán nào.
                </td>
              </tr>
            ) : filtered.map(p => (
              <tr key={p.id} className="hover:brightness-95 transition-all"
                  style={{ backgroundColor: 'var(--color-surface-container-lowest)' }}>
                <td className="px-4 py-4" style={{ color: 'var(--color-on-surface-variant)' }}>
                  {new Date(p.ngay_thanh_toan).toLocaleDateString('vi-VN')}
                </td>
                <td className="px-4 py-4 font-mono text-xs font-bold" style={{ color: 'var(--color-on-surface-variant)' }}>
                  {p.invoices?.so_hoa_don}
                </td>
                <td className="px-4 py-4">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold"
                        style={{ backgroundColor: 'color-mix(in srgb, var(--color-primary) 10%, transparent)', color: 'var(--color-primary)' }}>
                    {p.invoices?.rooms?.ma_phong}
                  </span>
                </td>
                <td className="px-4 py-4 text-right font-black text-emerald-600 dark:text-emerald-400 text-base">
                  {fmt(p.amount)}
                </td>
                <td className="px-4 py-4 text-center">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <span className="material-symbols-outlined text-sm">
                      {p.payment_method === 'transfer' ? 'account_balance' : 'payments'}
                    </span>
                    {p.payment_method === 'transfer' ? 'Chuyển khoản' : 'Tiền mặt'}
                  </span>
                </td>
                <td className="px-4 py-4 text-slate-400 text-xs italic hidden md:table-cell overflow-hidden max-w-xs truncate">
                  {p.ghi_chu ?? '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
