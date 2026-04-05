'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useLanguage } from '@/hooks/useLanguage'

type Room = { id: string; ma_phong: string; ten_phong: string }
type Reading = {
  id: string
  room_id: string
  thang_nam: string
  chi_so_dien_cu: number
  chi_so_dien_moi: number
  chi_so_nuoc_cu: number
  chi_so_nuoc_moi: number
}

const thisMonth = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
}

export function MeterInput() {
  const { lang } = useLanguage()
  const supabase = createClient()
  const [rooms, setRooms] = useState<Room[]>([])
  const [readings, setReadings] = useState<Reading[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedMonth, setSelectedMonth] = useState(thisMonth())
  const [editingRoom, setEditingRoom] = useState<Room | null>(null)
  const [form, setForm] = useState({ chi_so_dien_cu: 0, chi_so_dien_moi: 0, chi_so_nuoc_cu: 0, chi_so_nuoc_moi: 0 })
  const [saving, setSaving] = useState(false)

  const fetchData = useCallback(async () => {
    setLoading(true)
    const [{ data: r }, { data: rd }] = await Promise.all([
      supabase.from('rooms').select('id, ma_phong, ten_phong').order('ma_phong'),
      supabase.from('meter_readings').select('*').eq('thang_nam', selectedMonth),
    ])
    setRooms(r ?? [])
    setReadings(rd ?? [])
    setLoading(false)
  }, [supabase, selectedMonth])

  useEffect(() => { fetchData() }, [fetchData])

  const getReading = (roomId: string) => readings.find(r => r.room_id === roomId)

  const openEdit = (room: Room) => {
    const r = getReading(room.id)
    setEditingRoom(room)
    setForm({
      chi_so_dien_cu: r?.chi_so_dien_cu ?? 0,
      chi_so_dien_moi: r?.chi_so_dien_moi ?? 0,
      chi_so_nuoc_cu: r?.chi_so_nuoc_cu ?? 0,
      chi_so_nuoc_moi: r?.chi_so_nuoc_moi ?? 0,
    })
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true)
    const existing = getReading(editingRoom!.id)
    const payload = { ...form, room_id: editingRoom!.id, thang_nam: selectedMonth }
    if (existing) {
      await supabase.from('meter_readings').update(form).eq('id', existing.id)
    } else {
      await supabase.from('meter_readings').insert(payload)
    }
    setSaving(false); setEditingRoom(null); fetchData()
  }

  const dien = (r: Reading) => r.chi_so_dien_moi - r.chi_so_dien_cu
  const nuoc = (r: Reading) => r.chi_so_nuoc_moi - r.chi_so_nuoc_cu

  return (
    <div className="p-4 lg:p-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-3xl font-black font-headline tracking-tight" style={{ color: 'var(--color-on-surface)' }}>{lang.meters.title}</h2>
          <p className="text-sm font-medium mt-1 opacity-70 flex items-center gap-2" style={{ color: 'var(--color-on-surface-variant)' }}>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
               <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-pulse"></span>
               {rooms.length} {lang.shared.room}
            </span>
            <span className="opacity-30">·</span>
            {lang.meters.desc}
          </p>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--color-on-surface-variant)' }}>{lang.meters.month}</label>
          <input type="month" value={selectedMonth.slice(0, 7)}
            onChange={e => setSelectedMonth(e.target.value + '-01')}
            className="px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400/30"
            style={{
              backgroundColor: 'var(--color-surface-container-low)',
              borderColor: 'var(--color-outline-variant)',
              color: 'var(--color-on-surface)'
            }} />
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
          <span className="material-symbols-outlined text-5xl mb-2 block">electric_meter</span>
          <p>{lang.meters.no_rooms}</p>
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
                  <th className="px-4 py-3 text-left">{lang.shared.room}</th>
                  <th className="px-4 py-3 text-center">{lang.meters.old_elec}</th>
                  <th className="px-4 py-3 text-center">{lang.meters.new_elec}</th>
                  <th className="px-4 py-3 text-center">{lang.meters.elec_usage}</th>
                  <th className="px-4 py-3 text-center">{lang.meters.old_water}</th>
                  <th className="px-4 py-3 text-center">{lang.meters.new_water}</th>
                  <th className="px-4 py-3 text-center">{lang.meters.water_usage}</th>
                  <th className="px-4 py-3 text-center">{lang.shared.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {rooms.map(room => {
                  const rd = getReading(room.id)
                  return (
                    <tr key={room.id} className="hover:bg-slate-50/50">
                      <td className="px-4 py-3">
                        <span className="font-bold text-indigo-600">{room.ma_phong}</span>
                        <p className="text-xs text-slate-400">{room.ten_phong}</p>
                      </td>
                      <td className="px-4 py-3 text-center text-slate-600">{rd ? rd.chi_so_dien_cu : '—'}</td>
                      <td className="px-4 py-3 text-center text-slate-600">{rd ? rd.chi_so_dien_moi : '—'}</td>
                      <td className="px-4 py-3 text-center font-semibold text-amber-600">{rd ? `${dien(rd)} kWh` : '—'}</td>
                      <td className="px-4 py-3 text-center text-slate-600">{rd ? rd.chi_so_nuoc_cu : '—'}</td>
                      <td className="px-4 py-3 text-center text-slate-600">{rd ? rd.chi_so_nuoc_moi : '—'}</td>
                      <td className="px-4 py-3 text-center font-semibold text-blue-600">{rd ? `${nuoc(rd)} m³` : '—'}</td>
                      <td className="px-4 py-3 text-center">
                        <button onClick={() => openEdit(room)} className="p-1.5 rounded-lg transition-all hover:brightness-90"
                          style={{ color: 'var(--color-on-surface-variant)', backgroundColor: 'var(--color-surface-container-low)' }}>
                          <span className="material-symbols-outlined text-base">{rd ? 'edit' : 'add'}</span>
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {rooms.map(room => {
              const rd = getReading(room.id)
              return (
                <div key={room.id} className="rounded-xl border border-ghost shadow-ambient p-4"
                  style={{ backgroundColor: 'var(--color-surface-container-lowest)' }}>
                  <div className="flex justify-between items-center mb-3">
                    <div>
                      <span className="font-bold text-indigo-600 dark:text-indigo-400">{room.ma_phong}</span>
                      <p className="text-xs" style={{ color: 'var(--color-on-surface-variant)' }}>{room.ten_phong}</p>
                    </div>
                    <button onClick={() => openEdit(room)}
                      className="px-3 py-1.5 border rounded-lg text-xs font-semibold transition-all"
                      style={{ borderColor: 'var(--color-outline-variant)', color: 'var(--color-on-surface-variant)' }}>
                      {rd ? lang.meters.edit : lang.meters.input}
                    </button>
                  </div>
                  {rd ? (
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div className="rounded-lg p-2"
                        style={{ backgroundColor: 'color-mix(in srgb, var(--color-primary) 10%, transparent)', color: 'var(--color-primary)' }}>
                        <p className="text-xs opacity-75">{lang.meters.elec_usage}</p>
                        <p className="font-bold font-headline">{dien(rd)} kWh</p>
                      </div>
                      <div className="rounded-lg p-2"
                        style={{ backgroundColor: 'color-mix(in srgb, var(--color-secondary) 15%, transparent)', color: 'var(--color-secondary)' }}>
                        <p className="text-xs opacity-75">{lang.meters.water_usage}</p>
                        <p className="font-bold font-headline">{nuoc(rd)} m³</p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm italic" style={{ color: 'var(--color-on-surface-variant)' }}>{lang.meters.no_data}</p>
                  )}
                </div>
              )
            })}
          </div>
        </>
      )}

      {/* Modal */}
      {editingRoom && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="rounded-2xl shadow-2xl w-full max-w-md border border-ghost"
            style={{ backgroundColor: 'var(--color-surface-container-lowest)' }}>
            <div className="flex items-center justify-between px-6 py-4 border-b"
              style={{ borderColor: 'var(--color-outline-variant)' }}>
              <h3 className="font-bold font-headline" style={{ color: 'var(--color-on-surface)' }}>
                {lang.meters.input} — {editingRoom.ma_phong} ({selectedMonth.slice(0, 7)})
              </h3>
              <button onClick={() => setEditingRoom(null)} style={{ color: 'var(--color-on-surface-variant)' }}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--color-primary)' }}>⚡ {lang.meters.old_elec}</p>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--color-on-surface-variant)' }}>{lang.meters.old_elec}</label>
                  <input type="number" min="0" value={form.chi_so_dien_cu} onChange={e => setForm({ ...form, chi_so_dien_cu: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400/30"
                    style={{ backgroundColor: 'var(--color-surface-container-low)', borderColor: 'var(--color-outline-variant)', color: 'var(--color-on-surface)' }} />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--color-on-surface-variant)' }}>{lang.meters.new_elec}</label>
                  <input type="number" min="0" value={form.chi_so_dien_moi} onChange={e => setForm({ ...form, chi_so_dien_moi: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400/30"
                    style={{ backgroundColor: 'var(--color-surface-container-low)', borderColor: 'var(--color-outline-variant)', color: 'var(--color-on-surface)' }} />
                </div>
              </div>
              <div className="rounded-lg px-3 py-2 text-sm"
                style={{ backgroundColor: 'color-mix(in srgb, var(--color-primary) 10%, transparent)', color: 'var(--color-primary)' }}>
                {lang.meters.usage}: <span className="font-bold">{form.chi_so_dien_moi - form.chi_so_dien_cu} kWh</span>
              </div>

              <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--color-secondary)' }}>💧 {lang.meters.old_water}</p>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--color-on-surface-variant)' }}>{lang.meters.old_water}</label>
                  <input type="number" min="0" value={form.chi_so_nuoc_cu} onChange={e => setForm({ ...form, chi_so_nuoc_cu: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400/30"
                    style={{ backgroundColor: 'var(--color-surface-container-low)', borderColor: 'var(--color-outline-variant)', color: 'var(--color-on-surface)' }} />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--color-on-surface-variant)' }}>{lang.meters.new_water}</label>
                  <input type="number" min="0" value={form.chi_so_nuoc_moi} onChange={e => setForm({ ...form, chi_so_nuoc_moi: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400/30"
                    style={{ backgroundColor: 'var(--color-surface-container-low)', borderColor: 'var(--color-outline-variant)', color: 'var(--color-on-surface)' }} />
                </div>
              </div>
              <div className="rounded-lg px-3 py-2 text-sm"
                style={{ backgroundColor: 'color-mix(in srgb, var(--color-secondary) 15%, transparent)', color: 'var(--color-secondary)' }}>
                {lang.meters.usage}: <span className="font-bold">{form.chi_so_nuoc_moi - form.chi_so_nuoc_cu} m³</span>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setEditingRoom(null)}
                  className="flex-1 py-2.5 border rounded-xl text-sm font-semibold transition-colors"
                  style={{ borderColor: 'var(--color-outline-variant)', color: 'var(--color-on-surface-variant)' }}>{lang.shared.cancel}</button>
                <button type="submit" disabled={saving} className="flex-1 py-3 bg-indigo-600 text-white rounded-xl font-bold text-sm hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-500/20 active:scale-95 flex items-center justify-center gap-2 disabled:opacity-60">
                  {saving && <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>}
                  {lang.meters.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
