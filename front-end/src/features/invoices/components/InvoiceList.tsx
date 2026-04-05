'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { InvoicePrint } from './InvoicePrint'
import { useToast } from '@/hooks/useToast'
import { useLanguage } from '@/hooks/useLanguage'
import { SkeletonTableRow, SkeletonListCard } from '@/components/ui/skeleton'

type Room = { id: string; ma_phong: string; ten_phong: string; gia_thue_mac_dinh: number }
export type Invoice = {
  id: string; so_hoa_don: string; room_id: string; thang_nam: string
  tien_phong: number; so_dien_dung: number; tien_dien: number
  so_nuoc_dung: number; tien_nuoc: number; tien_internet: number
  tien_rac: number; tien_dich_vu_khac: number; tong_tien: number
  trang_thai: 'paid' | 'unpaid'; ngay_thanh_toan: string | null; ghi_chu: string | null
  chi_so_dien_cu: number; chi_so_dien_moi: number
  chi_so_nuoc_cu: number; chi_so_nuoc_moi: number
  rooms?: { 
    ma_phong: string; 
    ten_phong: string;
    tenants?: { ho_ten: string; da_roi_di: boolean }[]
  }
}

const toCurrency = (n: number) => n.toLocaleString('vi-VN') + 'đ'
const genSoHD = (maPhong: string, thang: string) =>
  `HD-${maPhong.toUpperCase()}-${thang.replace('-01', '').replace('-', '')}`

export function InvoiceList() {
  const supabase = createClient()
  const { lang, language } = useLanguage()
  const { success, info, error: toastError } = useToast()
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [rooms, setRooms] = useState<Room[]>([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [genMonth, setGenMonth] = useState(() => {
    const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  })
  const [viewInvoice, setViewInvoice] = useState<Invoice | null>(null)
  const [genResult, setGenResult] = useState<{ created: string[]; skipped: { room: string; reason: string }[] } | null>(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'unpaid'>('all')
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [bulkConfirm, setBulkConfirm] = useState<'selected' | 'all' | null>(null)
  const [deletingBulk, setDeletingBulk] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    setLoading(true)
    const [{ data: inv }, { data: r }] = await Promise.all([
      supabase.from('invoices').select('*, rooms(ma_phong, ten_phong, tenants(ho_ten, da_roi_di))').order('thang_nam', { ascending: false }).order('created_at', { ascending: false }),
      supabase.from('rooms').select('id, ma_phong, ten_phong, gia_thue_mac_dinh').order('ma_phong'),
    ])
    setInvoices(inv ?? [])
    setRooms(r ?? [])
    setLoading(false)
  }, [supabase])

  useEffect(() => { fetchData() }, [fetchData])

  const handleGenerateMonth = async () => {
    setGenerating(true)
    const thang_nam = genMonth + '-01'
    const created: string[] = []
    const skipped: { room: string; reason: string }[] = []

    for (const room of rooms) {
      // ✅ RÀNG BUỘC: Kiểm tra phòng có khách đang thuê không
      const { data: activeTenant } = await supabase
        .from('tenants')
        .select('id, ho_ten')
        .eq('room_id', room.id)
        .eq('da_roi_di', false)
        .limit(1)
        .single()

      if (!activeTenant) {
        skipped.push({
          room: `${room.ma_phong} - ${room.ten_phong}`,
          reason: 'Không có khách đang thuê',
        })
        continue
      }

      // Kiểm tra đã tồn tại hoá đơn tháng này chưa
      const { data: existing } = await supabase
        .from('invoices')
        .select('id')
        .eq('room_id', room.id)
        .eq('thang_nam', thang_nam)
        .single()

      if (existing) {
        skipped.push({
          room: `${room.ma_phong} - ${room.ten_phong}`,
          reason: 'Hoá đơn tháng này đã tồn tại',
        })
        continue
      }

      // Get current month meter readings (if recorded)
      const { data: meter } = await supabase
        .from('meter_readings')
        .select('*')
        .eq('room_id', room.id)
        .eq('thang_nam', thang_nam)
        .single()

      // 💡 TRUY VẾT CHỈ SỐ: Tìm hoá đơn GẦN NHẤT CỦA PHÒNG (Không quan trọng thời gian hay khách thuê)
      // Điều này đảm bảo số điện chạy liên tục theo đồng hồ của PHÒNG.
      const { data: lastInv } = await supabase
        .from('invoices')
        .select('chi_so_dien_moi, chi_so_nuoc_moi')
        .eq('room_id', room.id)
        .order('thang_nam', { ascending: false })
        .limit(1)
        .single()

      // Lấy số cũ: Ưu tiên số đã chốt trong meter_readings -> Sau đó tới số mới của hoá đơn gần nhất
      const sdc = meter?.chi_so_dien_cu ?? lastInv?.chi_so_dien_moi ?? 0
      const sdm = meter?.chi_so_dien_moi ?? sdc 
      const snc = meter?.chi_so_nuoc_cu ?? lastInv?.chi_so_nuoc_moi ?? 0
      const snm = meter?.chi_so_nuoc_moi ?? snc

      // Get service config
      const { data: svc } = await supabase
        .from('services')
        .select('*')
        .eq('room_id', room.id)
        .single()

      const so_dien = sdm - sdc
      const so_nuoc = snm - snc
      const gia_dien = svc?.gia_dien ?? 3500
      const gia_nuoc = svc?.gia_nuoc ?? 15000
      const tien_internet = svc?.gia_internet ?? 0
      const tien_rac = svc?.gia_rac ?? 0
      const tien_khac = svc?.gia_dich_vu_khac ?? 0

      const tien_dien = so_dien * gia_dien
      const tien_nuoc = so_nuoc * gia_nuoc
      const tong = room.gia_thue_mac_dinh + tien_dien + tien_nuoc + tien_internet + tien_rac + tien_khac

      await supabase.from('invoices').insert({
        so_hoa_don: genSoHD(room.ma_phong, thang_nam),
        room_id: room.id,
        thang_nam,
        tien_phong: room.gia_thue_mac_dinh,
        chi_so_dien_cu: sdc,
        chi_so_dien_moi: sdm,
        so_dien_dung: so_dien,
        tien_dien,
        chi_so_nuoc_cu: snc,
        chi_so_nuoc_moi: snm,
        so_nuoc_dung: so_nuoc,
        tien_nuoc,
        tien_internet,
        tien_rac,
        tien_dich_vu_khac: tien_khac,
        tong_tien: tong,
        trang_thai: 'unpaid',
      })

      created.push(`${room.ma_phong} (${activeTenant.ho_ten})`)
    }

    setGenerating(false)
    setGenResult({ created, skipped })
    fetchData()
    if (created.length > 0) {
      success(
        `${lang.shared.success}: ${created.length}`,
        skipped.length > 0 ? lang.rooms.all_delete_warning : lang.shared.success
      )
    } else {
      info(lang.shared.no_data, lang.shared.no_data)
    }
  }

  const togglePaid = async (inv: Invoice) => {
    const newStatus = inv.trang_thai === 'paid' ? 'unpaid' : 'paid'
    await supabase.from('invoices').update({
      trang_thai: newStatus,
      ngay_thanh_toan: newStatus === 'paid' ? new Date().toISOString().slice(0, 10) : null
    }).eq('id', inv.id)
    fetchData()
  }

  const handleDelete = async () => {
    if (!deleteId) return
    await supabase.from('invoices').delete().eq('id', deleteId)
    setDeleteId(null)
    fetchData()
  }

  const handleToggleSelect = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }

  const handleSelectAll = () => {
    if (selectedIds.length === filtered.length) setSelectedIds([])
    else setSelectedIds(filtered.map(inv => inv.id))
  }

  const handleBulkDelete = async () => {
    setDeletingBulk(true)
    try {
      const idsToDelete = bulkConfirm === 'all' ? invoices.map(i => i.id) : selectedIds
      const { error: err } = await supabase.from('invoices').delete().in('id', idsToDelete)
      if (err) throw err
      
      setSelectedIds([])
      setBulkConfirm(null)
      fetchData()
    } catch (err: any) {
      console.error(err)
    } finally {
      setDeletingBulk(false)
    }
  }

  const filtered = invoices
    .filter(inv => {
      const matchSearch = (inv.rooms?.ma_phong ?? '').toLowerCase().includes(search.toLowerCase()) ||
                          inv.so_hoa_don.toLowerCase().includes(search.toLowerCase())
      const matchStatus = statusFilter === 'all' ? true : inv.trang_thai === statusFilter
      return matchSearch && matchStatus
    })
    .sort((a, b) => {
      const dateA = new Date(a.thang_nam).getTime()
      const dateB = new Date(b.thang_nam).getTime()
      return sortOrder === 'desc' ? dateB - dateA : dateA - dateB
    })

  const Spinner = () => (
    <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  )

  return (
    <div className="p-4 lg:p-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h2 className="text-3xl font-black font-headline tracking-tight" style={{ color: 'var(--color-on-surface)' }}>{lang.invoices.title}</h2>
          <p className="text-sm font-medium mt-1 opacity-70 flex items-center gap-2" style={{ color: 'var(--color-on-surface-variant)' }}>
             <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 font-bold">
               {invoices.filter(i => i.trang_thai === 'unpaid').length} {lang.invoices.unpaid}
             </span>
             <span className="opacity-30">·</span>
             <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold">
               {invoices.filter(i => i.trang_thai === 'paid').length} {lang.invoices.paid}
             </span>
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-3 font-headline">
          {selectedIds.length > 0 && (
            <button
               onClick={() => setBulkConfirm('selected')}
               className="flex items-center gap-2 px-4 py-2.5 bg-red-500/10 text-red-600 rounded-xl font-bold text-sm hover:bg-red-500/20 transition-all border border-red-200 dark:border-red-500/20 shadow-sm"
            >
               <span className="material-symbols-outlined text-base">delete_sweep</span>
               {lang.shared.delete} {selectedIds.length}
            </button>
          )}
          <button
             onClick={() => setBulkConfirm('all')}
             className="flex items-center gap-2 px-4 py-2.5 border border-red-500/30 text-red-500 rounded-xl font-bold text-sm hover:bg-red-500 hover:text-white transition-all shadow-sm"
             style={{ backgroundColor: 'var(--color-surface-container-lowest)' }}
          >
             <span className="material-symbols-outlined text-base">delete_forever</span>
             {lang.rooms.delete_all}
          </button>
          <div className="hidden sm:block">
            <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--color-on-surface-variant)' }}>{lang.invoices.bill_date}</label>
            <input type="month" value={genMonth} onChange={e => setGenMonth(e.target.value)}
              className="px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400/30"
              style={{
                backgroundColor: 'var(--color-surface-container-low)',
                borderColor: 'var(--color-outline-variant)',
                color: 'var(--color-on-surface)'
              }} />
          </div>
          <button onClick={handleGenerateMonth} disabled={generating}
            className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-xl font-bold text-sm hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-500/20 active:scale-95 group">
            {generating ? <Spinner />
              : <span className="material-symbols-outlined text-base group-hover:rotate-90 transition-transform">auto_awesome</span>}
            {lang.shared.add}
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative flex-1 max-w-sm">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-xl" style={{ color: 'var(--color-on-surface-variant)' }}>search</span>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={lang.invoices.search}
            className="w-full pl-10 pr-4 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400/30"
            style={{
              backgroundColor: 'var(--color-surface-container-lowest)',
              borderColor: 'var(--color-outline-variant)',
              color: 'var(--color-on-surface)'
            }}
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value as any)}
            className="px-3 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400/30"
            style={{
              backgroundColor: 'var(--color-surface-container-lowest)',
              borderColor: 'var(--color-outline-variant)',
              color: 'var(--color-on-surface)'
            }}
          >
            <option value="all">{lang.invoices.total}</option>
            <option value="paid">{lang.invoices.paid}</option>
            <option value="unpaid">{lang.invoices.unpaid}</option>
          </select>

          <button
            onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
            className="flex items-center gap-2 px-3 py-2.5 border rounded-xl transition-colors hover:brightness-95"
            style={{
              backgroundColor: 'var(--color-surface-container-lowest)',
              borderColor: 'var(--color-outline-variant)',
            }}
          >
            <span className="material-symbols-outlined text-lg" style={{ color: 'var(--color-on-surface-variant)' }}>sort</span>
            <span className="text-sm font-medium" style={{ color: 'var(--color-on-surface)' }}>
              {sortOrder === 'desc' ? lang.shared.success : lang.shared.error}
            </span>
          </button>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <>
          <div className="hidden md:block rounded-2xl overflow-hidden glass shadow-ambient" style={{ border: '1px solid var(--color-outline-variant)' }}>
            <table className="w-full text-sm">
              <thead style={{ backgroundColor: 'var(--color-surface-container-low)' }}>
                <tr>
                  <th className="px-4 py-3 text-left w-10">
                    <input 
                      type="checkbox" 
                      onChange={handleSelectAll}
                      checked={filtered.length > 0 && selectedIds.length === filtered.length}
                      className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                    />
                  </th>
                  {[lang.invoices.id, lang.rooms.ma_phong, lang.invoices.bill_date, lang.invoices.total, lang.invoices.status, lang.shared.actions].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider last:text-center"
                      style={{ color: 'var(--color-on-surface-variant)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[1,2,3,4,5,6].map(i => <SkeletonTableRow key={i} cols={7} />)}
              </tbody>
            </table>
          </div>
          <div className="md:hidden space-y-3">
            {[1,2,3].map(i => <SkeletonListCard key={i} />)}
          </div>
        </>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <span className="material-symbols-outlined text-5xl mb-2 block">receipt_long</span>
          <p>{lang.shared.no_data}</p>
        </div>
      ) : (
        <>
          {/* Desktop */}
          <div className="hidden md:block rounded-2xl border border-ghost shadow-ambient overflow-hidden" 
               style={{ backgroundColor: 'var(--color-surface-container-lowest)' }}>
            <table className="w-full text-sm">
              <thead className="text-xs uppercase tracking-wider" 
                     style={{ backgroundColor: 'var(--color-surface-container-low)', color: 'var(--color-on-surface-variant)' }}>
                <tr>
                  <th className="px-4 py-3 text-left w-10">
                    <input 
                      type="checkbox" 
                      onChange={handleSelectAll}
                      checked={filtered.length > 0 && selectedIds.length === filtered.length}
                      className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                    />
                  </th>
                  <th className="px-4 py-3 text-left">{lang.invoices.id}</th>
                  <th className="px-4 py-3 text-left">{lang.rooms.ma_phong}</th>
                  <th className="px-4 py-3 text-center">{lang.invoices.bill_date}</th>
                  <th className="px-4 py-3 text-right">{lang.invoices.total}</th>
                  <th className="px-4 py-3 text-center">{lang.invoices.status}</th>
                  <th className="px-4 py-3 text-center">{lang.shared.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                {filtered.map(inv => (
                  <tr key={inv.id} className={`hover:brightness-95 transition-all ${selectedIds.includes(inv.id) ? 'bg-indigo-500/5' : ''}`}
                    style={{ backgroundColor: selectedIds.includes(inv.id) ? 'color-mix(in srgb, var(--color-primary-fixed) 5%, var(--color-surface-container-lowest))' : 'var(--color-surface-container-lowest)' }}>
                    <td className="px-4 py-3">
                      <input 
                        type="checkbox" 
                        checked={selectedIds.includes(inv.id)}
                        onChange={() => handleToggleSelect(inv.id)}
                        className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                      />
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-400">{inv.so_hoa_don}</td>
                    <td className="px-4 py-3 font-semibold text-indigo-600">{inv.rooms?.ma_phong}</td>
                    <td className="px-4 py-3 text-center text-slate-600">{inv.thang_nam.slice(0, 7)}</td>
                    <td className="px-4 py-3 text-right font-bold text-slate-800">{toCurrency(inv.tong_tien)}</td>
                    <td className="px-4 py-3 text-center">
                      <button onClick={() => togglePaid(inv)}
                        className={`inline-flex items-center transition-all hover:brightness-105 ${inv.trang_thai === 'paid' ? 'badge-paid' : 'badge-unpaid'}`}>
                        {inv.trang_thai === 'paid' ? `✓ ${lang.invoices.paid}` : `⏳ ${lang.invoices.unpaid}`}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button onClick={() => setViewInvoice(inv)} className="p-1.5 text-slate-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-500/20 rounded-lg transition-colors" title={lang.shared.description}>
                          <span className="material-symbols-outlined text-base">visibility</span>
                        </button>
                        <button onClick={() => setDeleteId(inv.id)} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/20 rounded-lg transition-colors" title={lang.shared.delete}>
                          <span className="material-symbols-outlined text-base">delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile */}
          <div className="md:hidden space-y-3">
            {filtered.map(inv => (
              <div key={inv.id} className={`rounded-xl border shadow-ambient p-4 relative ${selectedIds.includes(inv.id) ? 'border-indigo-500 ring-2 ring-indigo-500/20' : 'border-ghost'}`}
                   style={{ backgroundColor: 'var(--color-surface-container-lowest)' }}>
                <div className="absolute top-4 left-4 z-10">
                  <input 
                    type="checkbox" 
                    checked={selectedIds.includes(inv.id)}
                    onChange={() => handleToggleSelect(inv.id)}
                    className="w-5 h-5 rounded-lg border-gray-300 text-indigo-600 focus:ring-indigo-500 shadow-sm"
                  />
                </div>
                <div className="flex justify-between items-start mb-2 pl-8">
                  <div>
                    <span className="font-bold text-indigo-600 dark:text-indigo-400">{inv.rooms?.ma_phong}</span>
                    <p className="text-xs font-mono" style={{ color: 'var(--color-on-surface-variant)' }}>{inv.so_hoa_don}</p>
                  </div>
                  <span className={`inline-flex items-center ${inv.trang_thai === 'paid' ? 'badge-paid' : 'badge-unpaid'}`}>
                    {inv.trang_thai === 'paid' ? lang.invoices.paid : lang.invoices.unpaid}
                  </span>
                </div>
                <p className="text-lg font-black mb-3" style={{ color: 'var(--color-on-surface)' }}>{toCurrency(inv.tong_tien)}</p>
                <div className="flex gap-2">
                  <button onClick={() => togglePaid(inv)} 
                    className="flex-1 py-2 border rounded-lg text-xs font-semibold transition-all"
                    style={{ borderColor: 'var(--color-outline-variant)', color: 'var(--color-on-surface-variant)' }}>
                    {inv.trang_thai === 'paid' ? lang.invoices.unpaid : lang.invoices.paid}
                  </button>
                  <button onClick={() => setDeleteId(inv.id)} 
                    className="flex-1 py-2 border rounded-lg text-xs font-semibold text-red-500 border-red-100 hover:bg-red-50 transition-all">
                    {lang.shared.delete}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Delete Single Confirm */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center border border-ghost shadow-2xl" 
               style={{ backgroundColor: 'var(--color-surface-container-lowest)' }}>
            <div className="w-12 h-12 bg-red-100 dark:bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-red-500 text-2xl">receipt_long</span>
            </div>
            <h3 className="font-bold text-slate-800 dark:text-slate-100 font-headline mb-2">{lang.rooms.confirm_delete}</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">{lang.rooms.delete_warning}</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteId(null)}
                className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 transition-colors">
                Hủy
              </button>
              <button onClick={handleDelete}
                className="flex-1 py-2.5 bg-red-500 text-white rounded-xl text-sm font-semibold hover:bg-red-600 transition-colors shadow-md shadow-red-200">
                {lang.shared.delete}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Confirm */}
      {bulkConfirm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center border border-ghost shadow-2xl" 
               style={{ backgroundColor: 'var(--color-surface-container-lowest)' }}>
            <div className="w-12 h-12 bg-red-100 dark:bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-red-500 text-2xl">warning</span>
            </div>
            <h3 className="font-bold text-slate-800 dark:text-slate-100 font-headline mb-2">
              {bulkConfirm === 'all' ? lang.rooms.confirm_delete_all : lang.rooms.confirm_bulk_delete}
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
              {bulkConfirm === 'all' ? lang.rooms.all_delete_warning : lang.rooms.bulk_delete_warning}
            </p>
            <div className="flex gap-3">
              <button onClick={() => setBulkConfirm(null)}
                className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 transition-colors">
                Hủy
              </button>
              <button onClick={handleBulkDelete} disabled={deletingBulk}
                className="flex-1 py-2.5 bg-red-600 text-white rounded-xl text-sm font-semibold hover:bg-red-700 transition-colors shadow-md shadow-red-200 disabled:opacity-50">
                {deletingBulk ? lang.shared.loading : lang.shared.confirm}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Premium Invoice Print Modal */}
      {viewInvoice && (
        <InvoicePrint
          invoice={viewInvoice}
          onClose={() => setViewInvoice(null)}
          onPrint={() => window.print()}
        />
      )}

      {/* Generation Result Modal */}
      {genResult && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="rounded-2xl shadow-2xl w-full max-w-md max-h-[85vh] overflow-y-auto border border-ghost"
               style={{ backgroundColor: 'var(--color-surface-container-lowest)' }}>
            {/* Header */}
            <div className="px-6 py-5 border-b sticky top-0 z-10"
                 style={{ backgroundColor: 'var(--color-surface-container-lowest)', borderColor: 'var(--color-outline-variant)' }}>
              <div className="flex items-center justify-between">
                <h3 className="font-bold font-headline text-lg" style={{ color: 'var(--color-on-surface)' }}>{lang.invoices.title}</h3>
                <button onClick={() => setGenResult(null)} style={{ color: 'var(--color-on-surface-variant)' }}>
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>
              <p className="text-sm mt-1" style={{ color: 'var(--color-on-surface-variant)' }}>{lang.rooms.ma_phong} {genMonth.replace('-', '/')}</p>
            </div>

            <div className="p-6 space-y-5">
              {/* Created */}
              {genResult.created.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-6 h-6 bg-emerald-500 rounded-full flex items-center justify-center">
                      <span className="material-symbols-outlined text-white text-sm">check</span>
                    </div>
                    <p className="font-bold text-emerald-700 text-sm">
                      {lang.shared.success}: {genResult.created.length}
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    {genResult.created.map((r, i) => (
                      <div key={i} className="flex items-center gap-2 px-3 py-2 bg-emerald-50 rounded-lg text-sm text-emerald-700">
                        <span className="material-symbols-outlined text-base text-emerald-500">receipt_long</span>
                        {r}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Skipped */}
              {genResult.skipped.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-6 h-6 bg-amber-400 rounded-full flex items-center justify-center">
                      <span className="material-symbols-outlined text-white text-sm">skip_next</span>
                    </div>
                    <p className="font-bold text-amber-700 text-sm">
                      {lang.rooms.room_empty}: {genResult.skipped.length}
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    {genResult.skipped.map((s, i) => (
                      <div key={i} className="px-3 py-2 bg-amber-50 rounded-lg border border-amber-100">
                        <p className="text-sm font-semibold text-amber-800">{s.room}</p>
                        <p className="text-xs text-amber-600 mt-0.5 flex items-center gap-1">
                          <span className="material-symbols-outlined text-xs">info</span>
                          {s.reason}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Empty result */}
              {genResult.created.length === 0 && genResult.skipped.length === 0 && (
                <div className="text-center py-4 text-slate-400">
                  <span className="material-symbols-outlined text-4xl mb-2 block">inbox</span>
                  <p className="text-sm">Không có phòng nào để xử lý</p>
                </div>
              )}

              <button
                onClick={() => setGenResult(null)}
                className="w-full py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-colors"
              >
                {lang.shared.cancel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
