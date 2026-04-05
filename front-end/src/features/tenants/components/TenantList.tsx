'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/hooks/useToast'
import { useLanguage } from '@/hooks/useLanguage'
import { SkeletonTableRow, SkeletonListCard } from '@/components/ui/skeleton'

type Room = { id: string; ma_phong: string; ten_phong: string }

type Tenant = {
  id: string
  ho_ten: string
  so_cccd: string | null
  so_dien_thoai: string | null
  ngay_sinh: string | null
  dia_chi: string | null
  da_roi_di: boolean
  ghi_chu: string | null
  room_id: string | null
  rooms?: { ma_phong: string; ten_phong: string } | null
  created_at: string
}

type FormData = {
  ho_ten: string
  so_cccd: string
  so_dien_thoai: string
  ngay_sinh: string | null
  dia_chi: string
  da_roi_di: boolean
  ghi_chu: string
  room_id: string | null
}

const emptyForm: FormData = {
  ho_ten: '', so_cccd: '', so_dien_thoai: '', ngay_sinh: null,
  dia_chi: '', da_roi_di: false, ghi_chu: '', room_id: null,
}

export function TenantList() {
  const supabase = createClient()
  const { lang } = useLanguage()
  const { success, error: toastError } = useToast()
  const [tenants, setTenants] = useState<Tenant[]>([])
  const [rooms, setRooms] = useState<Room[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<Tenant | null>(null)
  const [form, setForm] = useState<FormData>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [showInactive, setShowInactive] = useState(false)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [bulkConfirm, setBulkConfirm] = useState<'selected' | 'all' | null>(null)
  const [deletingBulk, setDeletingBulk] = useState(false)

  const fetchData = useCallback(async () => {
    setLoading(true)
    const [{ data: t }, { data: r }] = await Promise.all([
      supabase
        .from('tenants')
        .select('*, rooms(ma_phong, ten_phong)')
        .order('ho_ten'),
      supabase.from('rooms').select('id, ma_phong, ten_phong').order('ma_phong'),
    ])
    setTenants(t ?? [])
    setRooms(r ?? [])
    setLoading(false)
  }, [supabase])

  useEffect(() => { fetchData() }, [fetchData])

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm)
    setShowModal(true)
  }

  const openEdit = (t: Tenant) => {
    setEditing(t)
    setForm({
      ho_ten: t.ho_ten,
      so_cccd: t.so_cccd ?? '',
      so_dien_thoai: t.so_dien_thoai ?? '',
      ngay_sinh: t.ngay_sinh,
      dia_chi: t.dia_chi ?? '',
      da_roi_di: t.da_roi_di,
      ghi_chu: t.ghi_chu ?? '',
      room_id: t.room_id,
    })
    setShowModal(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    const payload = {
      ...form,
      room_id: form.room_id || null,
      so_cccd: form.so_cccd || null,
      so_dien_thoai: form.so_dien_thoai || null,
      dia_chi: form.dia_chi || null,
      ghi_chu: form.ghi_chu || null,
    }
    if (editing) {
      await supabase.from('tenants').update(payload).eq('id', editing.id)
    } else {
      await supabase.from('tenants').insert(payload)
    }
    setSaving(false)
    setShowModal(false)
    fetchData()
  }

  const handleDelete = async () => {
    if (!deleteId) return
    await supabase.from('tenants').delete().eq('id', deleteId)
    setDeleteId(null)
    fetchData()
  }

  const handleToggleSelect = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }

  const handleSelectAll = () => {
    if (selectedIds.length === filtered.length) setSelectedIds([])
    else setSelectedIds(filtered.map(t => t.id))
  }

  const handleBulkDelete = async () => {
    setDeletingBulk(true)
    try {
      const idsToDelete = bulkConfirm === 'all' ? tenants.map(t => t.id) : selectedIds
      const { error: err } = await supabase.from('tenants').delete().in('id', idsToDelete)
      if (err) throw err
      
      success(lang.shared.success, bulkConfirm === 'all' ? lang.rooms.confirm_delete_all : lang.shared.success)
      setSelectedIds([])
      setBulkConfirm(null)
      fetchData()
    } catch (err: any) {
      toastError(lang.shared.error, err.message)
    } finally {
      setDeletingBulk(false)
    }
  }

  const filtered = tenants.filter(t => {
    const matchSearch =
      t.ho_ten.toLowerCase().includes(search.toLowerCase()) ||
      (t.so_dien_thoai ?? '').includes(search) ||
      (t.rooms?.ma_phong ?? '').toLowerCase().includes(search.toLowerCase())
    const matchActive = showInactive ? true : !t.da_roi_di
    return matchSearch && matchActive
  })

  const Spinner = () => (
    <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  )

  const inputCls = "input-editorial w-full font-medium shadow-none"
  const inputStyle = {
    backgroundColor: 'var(--color-surface-container-lowest)',
    borderColor: 'var(--color-outline-variant)',
    color: 'var(--color-on-surface)',
    borderWidth: '1px',
    borderStyle: 'solid'
  }

  return (
    <div className="p-4 lg:p-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-3xl font-black font-headline tracking-tight" style={{ color: 'var(--color-on-surface)' }}>{lang.tenants.title}</h2>
          <p className="text-sm font-medium mt-1 opacity-70 flex items-center gap-2" style={{ color: 'var(--color-on-surface-variant)' }}>
             <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
               <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-pulse"></span>
               {tenants.length} {lang.tenants.name}
             </span>
             <span className="opacity-30">·</span>
             <span className="text-emerald-600 dark:text-emerald-400 font-bold">{tenants.filter(t => !t.da_roi_di).length} {lang.tenants.active}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {selectedIds.length > 0 && (
            <button
              onClick={() => setBulkConfirm('selected')}
              className="flex items-center gap-2 px-4 py-2.5 bg-red-500/10 text-red-600 rounded-xl font-bold text-sm hover:bg-red-500/20 transition-all border border-red-200 dark:border-red-500/20"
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
          <button
            onClick={openCreate}
            className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-xl font-bold text-sm hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-500/20 active:scale-95 group"
          >
            <span className="material-symbols-outlined text-base group-hover:rotate-90 transition-transform">person_add</span>
            {lang.tenants.add_new}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1 max-w-sm">
          <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-xl" style={{ color: 'var(--color-on-surface-variant)' }}>search</span>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={lang.tenants.search}
            className="w-full !pl-12 pr-4 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400/30 font-medium input-editorial"
            style={inputStyle}
          />
        </div>
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={showInactive}
            onChange={e => setShowInactive(e.target.checked)}
            className="rounded accent-indigo-600"
          />
          <span className="text-sm text-slate-600">{lang.tenants.left} ?</span>
        </label>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <svg className="animate-spin h-8 w-8 text-indigo-500" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <span className="material-symbols-outlined text-5xl mb-2 block">group</span>
          <p className="font-medium">{lang.shared.no_data}</p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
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
                  <th className="px-4 py-3 text-left">{lang.tenants.name}</th>
                  <th className="px-4 py-3 text-left">{lang.rooms.ma_phong}</th>
                  <th className="px-4 py-3 text-left">{lang.tenants.phone}</th>
                  <th className="px-4 py-3 text-left">{lang.tenants.id_card}</th>
                  <th className="px-4 py-3 text-center">{lang.tenants.status}</th>
                  <th className="px-4 py-3 text-center">{lang.shared.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--color-outline-variant)' }}>
                {filtered.map(t => (
                  <tr key={t.id} className={`hover:brightness-95 transition-all ${t.da_roi_di ? 'opacity-55' : ''} ${selectedIds.includes(t.id) ? 'bg-indigo-500/5' : ''}`}
                      style={{ backgroundColor: selectedIds.includes(t.id) ? 'color-mix(in srgb, var(--color-primary-fixed) 5%, var(--color-surface-container-lowest))' : 'var(--color-surface-container-lowest)' }}>
                    <td className="px-4 py-3">
                      <input 
                        type="checkbox" 
                        checked={selectedIds.includes(t.id)}
                        onChange={() => handleToggleSelect(t.id)}
                        className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                      />
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-200">{t.ho_ten}</td>
                    <td className="px-4 py-3">
                      {t.rooms ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-bold">
                          <span className="material-symbols-outlined text-xs">meeting_room</span>
                          {t.rooms.ma_phong}
                        </span>
                      ) : (
                        <span className="text-slate-400 text-xs italic">{lang.rooms.no_tenant}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{t.so_dien_thoai ?? '—'}</td>
                    <td className="px-4 py-3 text-slate-600 font-mono text-xs">{t.so_cccd ?? '—'}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex items-center ${t.da_roi_di ? 'badge-inactive' : 'badge-occupied'}`}>
                         {t.da_roi_di ? lang.tenants.left : lang.tenants.active}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        <button onClick={() => openEdit(t)} className="p-1.5 rounded-lg transition-all hover:brightness-90" 
                                style={{ color: 'var(--color-on-surface-variant)', backgroundColor: 'var(--color-surface-container-low)' }} title={lang.shared.edit}>
                          <span className="material-symbols-outlined text-base">edit</span>
                        </button>
                        <button onClick={() => setDeleteId(t.id)} className="p-1.5 rounded-lg transition-all hover:bg-red-500 hover:text-white"
                                style={{ color: 'var(--color-on-surface-variant)', backgroundColor: 'var(--color-surface-container-low)' }} title={lang.shared.delete}>
                          <span className="material-symbols-outlined text-base">delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {filtered.map(t => (
              <div key={t.id} className={`rounded-xl border shadow-ambient p-4 relative ${t.da_roi_di ? 'opacity-55' : ''} ${selectedIds.includes(t.id) ? 'border-indigo-500 ring-2 ring-indigo-500/20' : 'border-ghost'}`}
                   style={{ backgroundColor: 'var(--color-surface-container-lowest)' }}>
                <div className="absolute top-4 left-4 z-10">
                  <input 
                    type="checkbox" 
                    checked={selectedIds.includes(t.id)}
                    onChange={() => handleToggleSelect(t.id)}
                    className="w-5 h-5 rounded-lg border-gray-300 text-indigo-600 focus:ring-indigo-500 shadow-sm"
                  />
                </div>
                <div className="flex items-start justify-between mb-2 pl-8">
                  <div>
                    <p className="font-bold" style={{ color: 'var(--color-on-surface)' }}>{t.ho_ten}</p>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--color-on-surface-variant)' }}>{t.so_dien_thoai ?? '—'}</p>
                  </div>
                  <span className={`inline-flex items-center ${t.da_roi_di ? 'badge-inactive' : 'badge-occupied'}`}>
                    {t.da_roi_di ? lang.tenants.left : lang.tenants.active}
                  </span>
                </div>

                {/* Room badge */}
                <div className="mb-3">
                  {t.rooms ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-bold">
                      <span className="material-symbols-outlined text-xs">meeting_room</span>
                      Phòng {t.rooms.ma_phong} · {t.rooms.ten_phong}
                    </span>
                  ) : (
                    <span className="text-xs text-slate-400 italic">{lang.rooms.no_tenant}</span>
                  )}
                </div>

                <div className="flex gap-2">
                  <button onClick={() => openEdit(t)} className="flex-1 py-2 border border-slate-200 rounded-lg text-sm font-semibold text-slate-600 hover:border-indigo-400 hover:text-indigo-600 transition-colors">
                    {lang.shared.edit}
                  </button>
                  <button onClick={() => setDeleteId(t.id)} className="flex-1 py-2 border border-red-100 rounded-lg text-sm font-semibold text-red-500 hover:bg-red-50 transition-colors">
                    {lang.shared.delete}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Create / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto border border-ghost"
               style={{ backgroundColor: 'var(--color-surface-container-lowest)' }}>
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b sticky top-0 z-10"
                 style={{ backgroundColor: 'var(--color-surface-container-lowest)', borderColor: 'var(--color-outline-variant)' }}>
              <h3 className="font-bold font-headline" style={{ color: 'var(--color-on-surface)' }}>
                {editing ? lang.tenants.edit_tenant : lang.tenants.add_new}
              </h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              {/* Họ tên */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {lang.tenants.name} <span className="text-red-500">*</span>
                </label>
                <input
                  required
                  value={form.ho_ten}
                  onChange={e => setForm({ ...form, ho_ten: e.target.value })}
                  placeholder="Nguyễn Văn A"
                  className={inputCls}
                  style={inputStyle}
                />
              </div>

              {/* Phòng */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  <span className="flex items-center gap-1">
                    <span className="material-symbols-outlined text-sm text-indigo-500">meeting_room</span>
                    {lang.tenants.room}
                  </span>
                </label>
                <select
                  value={form.room_id ?? ''}
                  onChange={e => setForm({ ...form, room_id: e.target.value || null })}
                  className={inputCls}
                  style={inputStyle}
                >
                  <option value="">— {lang.tenants.all_rooms} —</option>
                  {rooms.map(r => (
                    <option key={r.id} value={r.id}>
                      {r.ma_phong} · {r.ten_phong}
                    </option>
                  ))}
                </select>
              </div>

              {/* SĐT + CCCD */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">{lang.tenants.phone}</label>
                  <input
                    value={form.so_dien_thoai ?? ''}
                    onChange={e => setForm({ ...form, so_dien_thoai: e.target.value })}
                    placeholder="09x xxx xxxx"
                    className={inputCls}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">{lang.tenants.id_card}</label>
                  <input
                    value={form.so_cccd ?? ''}
                    onChange={e => setForm({ ...form, so_cccd: e.target.value })}
                    placeholder="0123..."
                    className={inputCls}
                    style={inputStyle}
                  />
                </div>
              </div>

              {/* Ngày sinh */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">{lang.tenants.join_date}</label>
                <input
                  type="date"
                  value={form.ngay_sinh ?? ''}
                  onChange={e => setForm({ ...form, ngay_sinh: e.target.value || null })}
                  className={inputCls}
                  style={inputStyle}
                />
              </div>

              {/* Địa chỉ */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">{lang.shared.description}</label>
                <input
                  value={form.dia_chi ?? ''}
                  onChange={e => setForm({ ...form, dia_chi: e.target.value })}
                  placeholder="Số nhà, đường, phường/xã..."
                  className={inputCls}
                  style={inputStyle}
                />
              </div>

              {/* Ghi chú */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">{lang.shared.note}</label>
                <textarea
                  value={form.ghi_chu ?? ''}
                  onChange={e => setForm({ ...form, ghi_chu: e.target.value })}
                  rows={2}
                  className={`${inputCls} resize-none`}
                  style={inputStyle}
                />
              </div>

              {/* Đã rời đi */}
              <label className="flex items-center gap-2 cursor-pointer select-none p-3 rounded-lg"
                     style={{ backgroundColor: 'var(--color-surface-container-low)' }}>
                <input
                  type="checkbox"
                  checked={form.da_roi_di}
                  onChange={e => setForm({ ...form, da_roi_di: e.target.checked })}
                  className="rounded accent-indigo-600"
                />
                <span className="text-sm font-medium" style={{ color: 'var(--color-on-surface-variant)' }}>{lang.tenants.left}</span>
              </label>

              {/* Actions */}
              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  {lang.shared.cancel}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60 flex items-center justify-center gap-2 transition-colors"
                >
                  {saving && <Spinner />}
                  {editing ? lang.shared.update : lang.shared.add}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm Dialog */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center border border-ghost" style={{ backgroundColor: 'var(--color-surface-container-lowest)' }}>
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-red-500 text-2xl">person_remove</span>
            </div>
            <h3 className="font-bold text-slate-800 dark:text-slate-100 font-headline mb-2">{lang.rooms.confirm_delete}</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">{lang.rooms.delete_warning}</p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteId(null)}
                className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
              >
                {lang.shared.cancel}
              </button>
              <button
                onClick={handleDelete}
                className="flex-1 py-2.5 bg-red-500 text-white rounded-xl text-sm font-semibold hover:bg-red-600 transition-colors shadow-md shadow-red-200"
              >
                {lang.shared.delete}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Confirm Dialog */}
      {bulkConfirm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center border border-ghost" style={{ backgroundColor: 'var(--color-surface-container-lowest)' }}>
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-red-500 text-2xl">warning</span>
            </div>
            <h3 className="font-bold text-slate-800 dark:text-slate-100 font-headline mb-2">
              {bulkConfirm === 'all' ? lang.rooms.confirm_delete_all : lang.rooms.confirm_bulk_delete}
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
              {bulkConfirm === 'all' ? lang.rooms.all_delete_warning : lang.rooms.bulk_delete_warning}
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setBulkConfirm(null)}
                className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
              >
                {lang.shared.cancel}
              </button>
              <button
                onClick={handleBulkDelete}
                disabled={deletingBulk}
                className="flex-1 py-2.5 bg-red-600 text-white rounded-xl text-sm font-semibold hover:bg-red-700 transition-colors shadow-md shadow-red-200 disabled:opacity-50"
              >
                {deletingBulk ? lang.shared.loading : lang.shared.confirm}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
