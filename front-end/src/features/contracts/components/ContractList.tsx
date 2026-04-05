'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { SkeletonTableRow } from '@/components/ui/skeleton'
import { useLanguage } from '@/hooks/useLanguage'
import { useToast } from '@/hooks/useToast'

type Contract = {
  id: string
  tenant_id: string
  room_id: string
  start_date: string
  end_date: string | null
  deposit_amount: number
  status: 'active' | 'expired' | 'terminated'
  tenants?: { ho_ten: string }
  rooms?: { ma_phong: string }
}

const fmt = (n: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(n)

export function ContractList() {
  const supabase = createClient()
  const { lang } = useLanguage()
  const { info } = useToast()
  const [contracts, setContracts] = useState<Contract[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  const fetchContracts = useCallback(async () => {
    setLoading(true)
    // Try to fetch from contracts table, fallback to empty array if table doesn't exist
    const { data, error } = await supabase
      .from('contracts')
      .select('*, tenants(ho_ten), rooms(ma_phong)')
      .order('start_date', { ascending: false })
    
    if (error && error.code === '42P01') {
      // Table doesn't exist yet - common in initial setups
      setContracts([])
    } else {
      setContracts(data ?? [])
    }
    setLoading(false)
  }, [supabase])

  useEffect(() => { fetchContracts() }, [fetchContracts])

  const filtered = contracts.filter(c => 
    (c.tenants?.ho_ten ?? '').toLowerCase().includes(search.toLowerCase()) ||
    (c.rooms?.ma_phong ?? '').toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="p-4 lg:p-8 space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black font-headline tracking-tight" style={{ color: 'var(--color-on-surface)' }}>{lang.sidebar.contracts}</h2>
          <p className="text-sm font-medium mt-1 opacity-70 flex items-center gap-2" style={{ color: 'var(--color-on-surface-variant)' }}>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
               <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-pulse"></span>
               {contracts.length} {lang.sidebar.contracts}
            </span>
            <span className="opacity-30">·</span>
            {lang.contracts.desc}
          </p>
        </div>
        <button onClick={() => info('Chức năng đang phát triển', 'Chúng tôi đang hoàn thiện module hợp đồng thông minh.')}
          className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-xl font-bold text-sm hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-500/20 active:scale-95 group">
          <span className="material-symbols-outlined text-lg group-hover:rotate-90 transition-transform">add_task</span>
          {lang.contracts.add_new}
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xl">search</span>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Tìm theo tên khách, mã phòng..."
          className="w-full pl-10 pr-4 py-2.5 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400/30 bg-white dark:bg-slate-900"
        />
      </div>

      {/* Content */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="text-xs uppercase tracking-wider"
                 style={{ backgroundColor: 'var(--color-surface-container-low)', color: 'var(--color-on-surface-variant)' }}>
            <tr>
              <th className="px-4 py-4 text-left">{lang.tenants.name}</th>
              <th className="px-4 py-4 text-left">{lang.shared.room}</th>
              <th className="px-4 py-4 text-left">{lang.contracts.start_date}</th>
              <th className="px-4 py-4 text-left">{lang.contracts.end_date}</th>
              <th className="px-4 py-4 text-right">{lang.contracts.deposit}</th>
              <th className="px-4 py-4 text-center">{lang.contracts.status}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
            {loading ? (
              [1,2,3,4].map(i => <SkeletonTableRow key={i} cols={6} />)
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-20 text-center">
                  <div className="max-w-xs mx-auto">
                    <span className="material-symbols-outlined text-5xl text-slate-300 mb-2">description</span>
                    <p className="text-slate-400 font-medium italic">
                      Chưa có dữ liệu hợp đồng trong hệ thống.
                    </p>
                    <button className="mt-4 text-xs font-bold text-indigo-500 hover:underline">
                      Tạo hợp đồng ngay
                    </button>
                  </div>
                </td>
              </tr>
            ) : filtered.map(c => (
              <tr key={c.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors">
                <td className="px-4 py-4 font-bold text-slate-800 dark:text-white">
                  {c.tenants?.ho_ten}
                </td>
                <td className="px-4 py-4">
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 rounded text-xs font-bold">
                    {c.rooms?.ma_phong}
                  </span>
                </td>
                <td className="px-4 py-4 text-slate-600 dark:text-slate-400">
                  {new Date(c.start_date).toLocaleDateString('vi-VN')}
                </td>
                <td className="px-4 py-4 text-slate-600 dark:text-slate-400">
                  {c.end_date ? new Date(c.end_date).toLocaleDateString('vi-VN') : 'Vô thời hạn'}
                </td>
                <td className="px-4 py-4 text-right font-black text-amber-600 dark:text-amber-500">
                  {fmt(c.deposit_amount)}
                </td>
                <td className="px-4 py-4 text-center">
                  <span className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    c.status === 'active' ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400' : 
                    c.status === 'expired' ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400' : 
                    'bg-slate-100 dark:bg-slate-800 text-slate-500'
                  }`}>
                    {c.status === 'active' ? 'Còn hạn' : c.status === 'expired' ? 'Hết hạn' : 'Đã huỷ'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
