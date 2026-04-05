'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useLanguage } from '@/hooks/useLanguage'

type Room = { id: string; ma_phong: string; ten_phong: string }
type Service = {
  id: string
  room_id: string
  gia_dien: number
  gia_nuoc: number
  gia_internet: number
  gia_rac: number
  gia_dich_vu_khac: number
  ghi_chu_dich_vu: string | null
  rooms?: Room
}

export function ServiceConfig() {
  const supabase = createClient()
  const { lang } = useLanguage()
  const [rooms, setRooms] = useState<Room[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [loading, setLoading] = useState(true)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState({ gia_dien: 3500, gia_nuoc: 15000, gia_internet: 0, gia_rac: 0, gia_dich_vu_khac: 0, ghi_chu_dich_vu: '' })
  const [globalForm, setGlobalForm] = useState({ gia_dien: 3500, gia_nuoc: 15000, gia_phi_dvc: 0 })
  const [saving, setSaving] = useState(false)
  const [syncing, setSyncing] = useState(false)

  const fetchData = useCallback(async () => {
    setLoading(true)
    const [{ data: r }, { data: s }] = await Promise.all([
      supabase.from('rooms').select('id, ma_phong, ten_phong').order('ma_phong'),
      supabase.from('services').select('*, rooms(id, ma_phong, ten_phong)'),
    ])
    setRooms(r ?? [])
    setServices(s ?? [])
    setLoading(false)
  }, [supabase])

  useEffect(() => { fetchData() }, [fetchData])

  const getService = (roomId: string) => services.find(s => s.room_id === roomId)

  const openEdit = (roomId: string) => {
    const s = getService(roomId)
    setEditingId(roomId)
    setForm({
      gia_dien: s?.gia_dien ?? 3500,
      gia_nuoc: s?.gia_nuoc ?? 15000,
      gia_internet: s?.gia_internet ?? 0,
      gia_rac: s?.gia_rac ?? 0,
      gia_dich_vu_khac: s?.gia_dich_vu_khac ?? 0,
      ghi_chu_dich_vu: s?.ghi_chu_dich_vu ?? '',
    })
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true)
    const existing = getService(editingId!)
    if (existing) {
      await supabase.from('services').update(form).eq('id', existing.id)
    } else {
      await supabase.from('services').insert({ ...form, room_id: editingId })
    }
    setSaving(false); setEditingId(null); fetchData()
  }

  const handleApplyToAll = async () => {
    if (!confirm(`Bạn có chắc chắn muốn áp dụng giá này cho TOÀN BỘ ${rooms.length} phòng? Hành động này sẽ ghi đè cấu hình hiện tại.`)) return
    setSyncing(true)
    try {
      // For each room, update or insert
      const updates = rooms.map(room => ({
        room_id: room.id,
        gia_dien: globalForm.gia_dien,
        gia_nuoc: globalForm.gia_nuoc,
        gia_internet: 0,
        gia_rac: 0,
        gia_dich_vu_khac: globalForm.gia_phi_dvc,
        ghi_chu_dich_vu: 'Cấu hình chung'
      }))

      // Supabase upsert doesn't work well without primary key if we want to match on room_id
      // Better: delete all and re-insert if user allows, or loop
      // Given it's ~20 rooms, looping is fine for simplicity and reliability
      for (const update of updates) {
        const existing = getService(update.room_id)
        if (existing) await supabase.from('services').update(update).eq('id', existing.id)
        else await supabase.from('services').insert(update)
      }
      
      fetchData()
      alert('Đã áp dụng cấu hình chung cho tất cả các phòng!')
    } catch (err) {
      console.error(err)
    } finally {
      setSyncing(false)
    }
  }

  return (
    <div className="p-4 lg:p-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-3xl font-black font-headline tracking-tight" style={{ color: 'var(--color-on-surface)' }}>{lang.services.title}</h2>
          <p className="text-sm font-medium mt-1 opacity-70 flex items-center gap-2" style={{ color: 'var(--color-on-surface-variant)' }}>
             <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
               <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-pulse"></span>
               {rooms.length} {lang.shared.rooms}
            </span>
            <span className="opacity-30">·</span>
            {lang.services.desc}
          </p>
        </div>
      </div>

      {/* Global Config Section */}
      <div className="mb-8 rounded-3xl p-6 shadow-ambient border-ghost relative overflow-hidden"
           style={{ backgroundColor: 'var(--color-surface-container-low)' }}>
        <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
          <span className="material-symbols-outlined text-9xl">settings_suggest</span>
        </div>
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-4">
            <span className="material-symbols-outlined text-indigo-600 p-2 rounded-xl"
                  style={{ backgroundColor: 'var(--color-surface-container-high)' }}>auto_fix_high</span>
            <h3 className="font-bold text-lg" style={{ color: 'var(--color-on-surface)' }}>{lang.dashboard.quick_actions} — {lang.services.title}</h3>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-xs font-bold text-indigo-600/70 mb-1.5 uppercase tracking-wider">Giá điện (kWh)</label>
              <input type="number" value={globalForm.gia_dien} 
                onChange={e => setGlobalForm({...globalForm, gia_dien: Number(e.target.value)})}
                className="input-editorial font-bold transition-all"
                style={{ 
                  backgroundColor: 'var(--color-surface-container-lowest)',
                  borderColor: 'var(--color-outline-variant)',
                  color: 'var(--color-on-surface)'
                }} />
            </div>
            <div>
              <label className="block text-xs font-bold text-indigo-600/70 mb-1.5 uppercase tracking-wider">Giá nước (m³)</label>
              <input type="number" value={globalForm.gia_nuoc} 
                onChange={e => setGlobalForm({...globalForm, gia_nuoc: Number(e.target.value)})}
                className="input-editorial font-bold transition-all"
                style={{ 
                  backgroundColor: 'var(--color-surface-container-lowest)',
                  borderColor: 'var(--color-outline-variant)',
                  color: 'var(--color-on-surface)'
                }} />
            </div>
            <div>
              <label className="block text-xs font-bold text-indigo-600/70 mb-1.5 uppercase tracking-wider">Tổng phí dịch vụ/Phòng</label>
              <input type="number" value={globalForm.gia_phi_dvc} 
                onChange={e => setGlobalForm({...globalForm, gia_phi_dvc: Number(e.target.value)})}
                placeholder="Internet + Rác + Khác..."
                className="input-editorial font-bold transition-all"
                style={{ 
                  backgroundColor: 'var(--color-surface-container-lowest)',
                  borderColor: 'var(--color-outline-variant)',
                  color: 'var(--color-on-surface)'
                }} />
            </div>
            <button
              onClick={handleApplyToAll}
              disabled={syncing}
              className="px-6 py-3 bg-indigo-600 text-white rounded-xl font-bold text-sm hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-500/20 active:scale-95 group flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {syncing ? <><svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg> Đang áp dụng...</>
                       : <><span className="material-symbols-outlined text-base group-hover:rotate-180 transition-transform">sync_alt</span> {lang.shared.update}</>}
            </button>
          </div>
          <p className="text-xs mt-3 text-slate-500 dark:text-slate-400">
            <span className="font-bold text-amber-600">Lưu ý:</span> Bạn có thể cấu hình nhanh ở đây và nhấn áp dụng bộ giá này cho toàn bộ phòng trong 1 lần nhấn.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <svg className="animate-spin h-8 w-8 text-indigo-500" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        </div>
      ) : rooms.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <span className="material-symbols-outlined text-5xl mb-2 block">bolt</span>
          <p className="font-medium">Chưa có phòng nào. Hãy thêm phòng trước.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {rooms.map(room => {
            const svc = getService(room.id)
            const hasConfig = !!svc
            return (
              <div key={room.id} className="rounded-2xl border border-ghost shadow-ambient p-5"
                   style={{ backgroundColor: 'var(--color-surface-container-lowest)' }}>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <span className="font-bold text-indigo-600 dark:text-indigo-400 text-base">{room.ma_phong}</span>
                    <p className="text-sm" style={{ color: 'var(--color-on-surface-variant)' }}>{room.ten_phong}</p>
                  </div>
                  {hasConfig ? (
                    <span className="text-xs px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-full font-semibold">Đã cấu hình</span>
                  ) : (
                    <span className="text-xs px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full font-semibold">Chưa cấu hình</span>
                  )}
                </div>

                {hasConfig && (
                  <div className="space-y-1.5 mb-4">
                    {[
                      { label: 'Giá điện', val: svc.gia_dien, unit: '/kWh' },
                      { label: 'Giá nước', val: svc.gia_nuoc, unit: '/m³' },
                      { label: 'Phí dịch vụ', val: svc.gia_dich_vu_khac || (svc.gia_internet + svc.gia_rac), unit: '/tháng' },
                    ].map(item => (
                      <div key={item.label} className="flex justify-between text-sm">
                        <span style={{ color: 'var(--color-on-surface-variant)' }}>{item.label}</span>
                        <span className="font-semibold" style={{ color: 'var(--color-on-surface)' }}>{item.val.toLocaleString('vi-VN')}đ{item.unit}</span>
                      </div>
                    ))}
                  </div>
                )}

                <button onClick={() => openEdit(room.id)}
                  className="w-full py-2 rounded-xl text-sm font-semibold border border-indigo-200 text-indigo-600 hover:bg-indigo-50 transition-colors flex items-center justify-center gap-1">
                  <span className="material-symbols-outlined text-base">{hasConfig ? 'edit' : 'add'}</span>
                  {hasConfig ? 'Sửa giá' : 'Cấu hình giá'}
                </button>
              </div>
            )
          })}
        </div>
      )}

      {/* Edit Modal */}
      {editingId && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="rounded-2xl shadow-2xl w-full max-w-md border border-ghost overflow-hidden"
               style={{ backgroundColor: 'var(--color-surface-container-lowest)' }}>
            <div className="flex items-center justify-between px-6 py-4 border-b sticky top-0 z-10"
                 style={{ backgroundColor: 'var(--color-surface-container-lowest)', borderColor: 'var(--color-outline-variant)' }}>
              <h3 className="font-bold font-headline" style={{ color: 'var(--color-on-surface)' }}>
                Cấu hình giá — {rooms.find(r => r.id === editingId)?.ma_phong}
              </h3>
              <button onClick={() => setEditingId(null)} style={{ color: 'var(--color-on-surface-variant)' }}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              {[
                { key: 'gia_dien', label: 'Giá điện (đ/kWh)' },
                { key: 'gia_nuoc', label: 'Giá nước (đ/m³)' },
                { key: 'gia_dich_vu_khac', label: 'Tổng phí dịch vụ cố định (đ/tháng)' },
              ].map(f => (
                <div key={f.key}>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">{f.label}</label>
                  <input type="number" min="0" value={(form as any)[f.key]}
                    onChange={e => setForm({ ...form, [f.key]: Number(e.target.value) })}
                    className="input-editorial font-medium transition-all"
                    style={{ 
                      backgroundColor: 'var(--color-surface-container-low)',
                      borderColor: 'var(--color-outline-variant)',
                      color: 'var(--color-on-surface)'
                    }} />
                </div>
              ))}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Ghi chú</label>
                <textarea value={form.ghi_chu_dich_vu} onChange={e => setForm({ ...form, ghi_chu_dich_vu: e.target.value })} rows={2}
                  className="input-editorial py-2 resize-none transition-all" 
                  style={{ 
                    backgroundColor: 'var(--color-surface-container-low)',
                    borderColor: 'var(--color-outline-variant)',
                    color: 'var(--color-on-surface)'
                  }} />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setEditingId(null)} className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50">Hủy</button>
                <button type="submit" disabled={saving} className="flex-1 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60 flex items-center justify-center gap-2">
                  {saving && <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>}
                  Lưu cấu hình
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
