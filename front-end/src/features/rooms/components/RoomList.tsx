'use client'

import * as XLSX from 'xlsx'
import { useState, useEffect, useCallback, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/hooks/useToast'
import { useLanguage } from '@/hooks/useLanguage'
import { SkeletonTableRow, SkeletonListCard } from '@/components/ui/skeleton'

type Room = {
  id: string
  ma_phong: string
  ten_phong: string
  gia_thue_mac_dinh: number
  trang_thai: 'available' | 'occupied'
  mo_ta: string | null
  created_at: string
  tenants?: { id: string; ho_ten: string; da_roi_di: boolean }[] | null
}

type RoommateForm = {
  ho_ten: string
  so_dien_thoai: string
  so_cccd: string
}

const emptyRoommate: RoommateForm = { ho_ten: '', so_dien_thoai: '', so_cccd: '' }

const empty: Omit<Room, 'id' | 'created_at'> = {
  ma_phong: '',
  ten_phong: '',
  gia_thue_mac_dinh: 0,
  trang_thai: 'available',
  mo_ta: '',
}

export function RoomList() {
  const supabase = createClient()
  const { lang, language } = useLanguage()
  const { success, error: toastError } = useToast()
  const [rooms, setRooms] = useState<Room[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<Room | null>(null)
  const [form, setForm] = useState(empty)
  const [saving, setSaving] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'available' | 'occupied'>('all')
  const [sortBy, setSortBy] = useState<'ma_phong' | 'gia_thue_mac_dinh'>('ma_phong')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [importing, setImporting] = useState(false)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [bulkConfirm, setBulkConfirm] = useState<'selected' | 'all' | null>(null)
  const [deletingBulk, setDeletingBulk] = useState(false)
  const inputCls = "input-editorial w-full font-medium shadow-none text-sm"
  const inputStyle = {
    backgroundColor: 'var(--color-surface-container-lowest)',
    borderColor: 'var(--color-outline-variant)',
    color: 'var(--color-on-surface)',
    borderWidth: '1px',
    borderStyle: 'solid'
  }

  const fetchRooms = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('rooms')
      .select('*, tenants(id, ho_ten, da_roi_di)')
      .order('ma_phong')
    setRooms(data ?? [])
    setLoading(false)
  }, [supabase])

  const [mateModal, setMateModal] = useState<Room | null>(null)
  const [mateForm, setMateForm] = useState(emptyRoommate)
  const [addingMate, setAddingMate] = useState(false)

  const handleAddMate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!mateModal) return
    setAddingMate(true)
    const { error: err } = await supabase.from('tenants').insert({
      ...mateForm,
      room_id: mateModal.id,
      da_roi_di: false
    })
    if (err) toastError(lang.shared.error, err.message)
    else {
      success(lang.shared.success, `${lang.shared.add} ${mateForm.ho_ten} ${lang.rooms.to_room} ${mateModal.ten_phong}`)
      setMateModal(null)
      fetchRooms()
    }
    setAddingMate(false)
  }

  useEffect(() => { fetchRooms() }, [fetchRooms])

  const openCreate = () => {
    setEditing(null)
    setForm(empty)
    setShowModal(true)
  }

  const openEdit = (room: Room) => {
    setEditing(room)
    setForm({ ma_phong: room.ma_phong, ten_phong: room.ten_phong, gia_thue_mac_dinh: room.gia_thue_mac_dinh, trang_thai: room.trang_thai, mo_ta: room.mo_ta ?? '' })
    setShowModal(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    if (editing) {
      const { error } = await supabase.from('rooms').update(form).eq('id', editing.id)
      if (error) toastError(lang.shared.error, error.message)
      else success(lang.shared.success, `${lang.rooms.edit_room} ${form.ten_phong} ${lang.shared.success}`)
    } else {
      const { error } = await supabase.from('rooms').insert(form)
      if (error) toastError(lang.shared.error, error.message)
      else success(lang.shared.success, `${lang.rooms.add_new} ${form.ten_phong} ${lang.shared.success}`)
    }
    setSaving(false)
    setShowModal(false)
    fetchRooms()
  }

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setImporting(true)

    const reader = new FileReader()
    reader.onload = async (evt) => {
      try {
        const dataArr = evt.target?.result as ArrayBuffer
        const wb = XLSX.read(dataArr, { type: 'array' })
        const wsname = wb.SheetNames[0]
        const ws = wb.Sheets[wsname]

        const allRows = XLSX.utils.sheet_to_json(ws, { header: 1 }) as any[][]
        if (!allRows || allRows.length === 0) throw new Error(`${lang.shared.error}: ${lang.shared.no_data}`)

        const norm = (s: string) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "")

        // Find the ACTUAL header row (scans top 10 rows for keywords)
        let headerIdx = -1
        for (let i = 0; i < Math.min(allRows.length, 10); i++) {
          const row = allRows[i].map(c => norm(String(c)))
          const hasMa = row.some(c => c.includes('ma'))
          const hasTen = row.some(c => c.includes('ten'))
          if (hasMa && hasTen) {
            headerIdx = i
            break
          }
        }

        if (headerIdx === -1) {
          throw new Error(`${lang.shared.error}: CSV Header mismatch`)
        }

        const headerRow = allRows[headerIdx].map(c => norm(String(c)))
        const findColIdx = (targets: string[]) => {
          const normTargets = targets.map(norm)
          return headerRow.findIndex(h => normTargets.some(t => h.includes(t) || t.includes(h)))
        }

        const idxMa = findColIdx(['maphong', 'ma', 'code'])
        const idxTen = findColIdx(['tenphong', 'ten', 'name'])
        const idxGia = findColIdx(['giathue', 'gia', 'price', 'rent'])
        const idxMoTa = findColIdx(['mota', 'ghichu', 'desc'])

        const roomsToImport = allRows.slice(headerIdx + 1).map(row => {
          const ma = String(row[idxMa] || "").trim()
          const ten = String(row[idxTen] || "").trim()

          let gia = 0
          if (idxGia !== -1) {
            const val = String(row[idxGia] || "0")
            gia = Number(val.replace(/[^0-9]/g, '')) || 0
          }

          const mo_ta = idxMoTa !== -1 ? String(row[idxMoTa] || "").trim() : ""

          return { ma_phong: ma, ten_phong: ten, gia_thue_mac_dinh: gia, trang_thai: 'available' as const, mo_ta }
        }).filter(r => r.ma_phong && r.ten_phong)

        if (roomsToImport.length > 0) {
          const { error: err } = await supabase.from('rooms').insert(roomsToImport)
          if (err) throw err
          success(lang.shared.success, `${lang.shared.add} ${roomsToImport.length} ${lang.rooms.room_total}`)
          fetchRooms()
        } else {
          toastError(lang.shared.error, lang.shared.no_data)
        }
      } catch (err: any) {
        toastError('Lỗi đọc file', err.message || 'Lỗi không xác định')
      } finally {
        setImporting(false)
        if (fileInputRef.current) fileInputRef.current.value = ''
      }
    }
    reader.readAsArrayBuffer(file)
  }



  const handleDelete = async () => {
    if (!deleteId) return
    const room = rooms.find(r => r.id === deleteId)
    await supabase.from('rooms').delete().eq('id', deleteId)
    setDeleteId(null)
    fetchRooms()
    success(lang.shared.success, room ? `${lang.shared.delete} ${room.ten_phong} ${lang.shared.success}` : lang.shared.success)
  }

  const filtered = rooms
    .filter(r => {
      const matchSearch = r.ma_phong.toLowerCase().includes(search.toLowerCase()) ||
        r.ten_phong.toLowerCase().includes(search.toLowerCase())
      const isOccupied = (r.tenants?.filter(t => !t.da_roi_di).length || 0) > 0
      const currentStatus = isOccupied ? 'occupied' : 'available'
      const matchStatus = statusFilter === 'all' ? true : currentStatus === statusFilter
      return matchSearch && matchStatus
    })
    .sort((a, b) => {
      let valA = a[sortBy]
      let valB = b[sortBy]
      if (typeof valA === 'string') {
        const res = valA.localeCompare(valB as string)
        return sortOrder === 'asc' ? res : -res
      }
      const res = (valA as number) - (valB as number)
      return sortOrder === 'asc' ? res : -res
    })

  const handleToggleSelect = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }

  const handleSelectAll = () => {
    if (selectedIds.length === filtered.length) setSelectedIds([])
    else setSelectedIds(filtered.map(r => r.id))
  }

  const handleBulkDelete = async () => {
    setDeletingBulk(true)
    try {
      const idsToDelete = bulkConfirm === 'all' ? rooms.map(r => r.id) : selectedIds
      const { error: err } = await supabase.from('rooms').delete().in('id', idsToDelete)
      if (err) throw err

      success(lang.shared.success, bulkConfirm === 'all' ? lang.rooms.confirm_delete_all : lang.shared.success)
      setSelectedIds([])
      setBulkConfirm(null)
      fetchRooms()
    } catch (err: any) {
      toastError(lang.shared.error, err.message)
    } finally {
      setDeletingBulk(false)
    }
  }

  return (
    <div className="p-4 lg:p-8">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h2 className="text-3xl font-black font-headline tracking-tight" style={{ color: 'var(--color-on-surface)' }}>{lang.rooms.title}</h2>
          <p className="text-sm font-medium mt-1 opacity-70 flex items-center gap-2" style={{ color: 'var(--color-on-surface-variant)' }}>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-pulse"></span>
              {rooms.length} {lang.rooms.room_total}
            </span>
            <span className="opacity-30">·</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-bold">{rooms.filter(r => r.trang_thai === 'available').length} {lang.rooms.room_empty}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={openCreate}
            className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-xl font-bold text-sm hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-500/20 active:scale-95 group"
          >
            <span className="material-symbols-outlined text-lg group-hover:rotate-90 transition-transform">add_circle</span>
            {lang.rooms.add_new}
          </button>
        </div>
      </div>

      {/* Control Bar */}
      <div className="bg-surface-container-lowest border border-ghost rounded-2xl p-3 mb-6 shadow-ambient-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4"
        style={{ backgroundColor: 'var(--color-surface-container-lowest)' }}>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-xl opacity-40">search</span>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={lang.rooms.search}
              className="w-full !pl-12 pr-4 py-2.5 rounded-xl text-sm font-medium input-editorial"
              style={inputStyle}
            />
          </div>

          {/* Grouped Filters */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value as any)}
              className="px-4 py-2.5 rounded-xl text-sm font-bold input-editorial w-[160px] cursor-pointer"
              style={inputStyle}
            >
              <option value="all">{lang.rooms.all_status}</option>
              <option value="available">🟢 {lang.rooms.available}</option>
              <option value="occupied">🔵 {lang.rooms.occupied}</option>
            </select>

          </div>
        </div>

        <div className="flex items-center gap-2 border-t lg:border-t-0 pt-3 lg:pt-0 border-ghost">
          {/* Utility Buttons */}
          <div className="flex items-center gap-1.5 p-1 bg-surface-container-low rounded-xl" style={{ backgroundColor: 'var(--color-surface-container-low)' }}>
            <button
              onClick={() => fileInputRef.current?.click()}
              title={lang.rooms.import_excel}
              className="p-2 rounded-lg hover:bg-white dark:hover:bg-slate-800 transition-all hover:shadow-sm"
              style={{ color: 'var(--color-on-surface-variant)' }}
            >
              <span className="material-symbols-outlined text-xl">upload_file</span>
            </button>

          </div>

          <div className="h-8 w-px bg-slate-200 dark:bg-slate-700 mx-1 hidden sm:block"></div>

          {/* Bulk Action Button */}
          {selectedIds.length > 0 ? (
            <button
              onClick={() => setBulkConfirm('selected')}
              className="flex items-center gap-2 px-4 py-2.5 bg-red-600 text-white rounded-xl font-bold text-sm hover:bg-red-700 shadow-lg shadow-red-500/20 transition-all animate-in slide-in-from-right-4"
            >
              <span className="material-symbols-outlined text-base">delete_sweep</span>
              {lang.shared.delete} {selectedIds.length}
            </button>
          ) : (
            <button
              onClick={() => setBulkConfirm('all')}
              className="px-4 py-2.5 rounded-xl text-sm font-bold border border-red-500/20 text-red-500/60 hover:text-red-500 hover:bg-red-500/5 transition-all"
            >
              {lang.rooms.delete_all}
            </button>
          )}
        </div>
      </div>

      {/* Table / Cards */}
      {loading ? (
        <>
          {/* Desktop skeleton */}
          <div className="hidden md:block rounded-2xl overflow-hidden glass shadow-ambient" style={{ border: '1px solid var(--color-outline-variant)' }}>
            <table className="w-full text-sm">
              <thead style={{ backgroundColor: 'var(--color-surface-container-low)' }}>
                <tr>
                  {['Mã phòng', 'Tên phòng', 'Giá thuê', 'Trạng thái', 'Thao tác'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider"
                      style={{ color: 'var(--color-on-surface-variant)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[1, 2, 3, 4, 5].map(i => <SkeletonTableRow key={i} cols={5} />)}
              </tbody>
            </table>
          </div>
          {/* Mobile skeleton */}
          <div className="md:hidden space-y-3">
            {[1, 2, 3].map(i => <SkeletonListCard key={i} />)}
          </div>
        </>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16" style={{ color: 'var(--color-on-surface-variant)' }}>
          <span className="material-symbols-outlined text-5xl mb-2 block">meeting_room</span>
          <p className="font-medium">{lang.shared.no_data}</p>
          <p className="text-sm mt-1">{lang.rooms.add_new} {lang.shared.add}</p>
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden md:block rounded-2xl border border-ghost shadow-ambient overflow-hidden"
            style={{ backgroundColor: 'var(--color-surface-container-lowest)' }}>
            <table className="w-full text-sm">
              <thead className="text-xs uppercase tracking-wider"
                style={{ backgroundColor: 'var(--color-surface-container-low)', color: 'var(--color-on-surface-variant)' }}>
                <tr>
                  <th className="px-4 py-3 text-left">
                    <input
                      type="checkbox"
                      onChange={handleSelectAll}
                      checked={filtered.length > 0 && selectedIds.length === filtered.length}
                      className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                    />
                  </th>
                  <th className="px-4 py-3 text-left">{lang.rooms.ma_phong}</th>
                  <th className="px-4 py-3 text-left">{lang.rooms.ten_phong}</th>
                  <th className="px-4 py-3 text-left">{lang.rooms.tenant_name}</th>
                  <th className="px-4 py-3 text-right">{lang.rooms.price}</th>
                  <th className="px-4 py-3 text-center">{lang.rooms.status}</th>
                  <th className="px-4 py-3 text-center">{lang.shared.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--color-outline-variant)' }}>
                {filtered.map(room => {
                  const activeTenants = room.tenants?.filter(t => !t.da_roi_di) || []
                  const isOccupied = activeTenants.length > 0
                  const statusKey = isOccupied ? 'occupied' : 'available'

                  return (
                    <tr key={room.id} className={`hover:brightness-95 transition-all border-b ${selectedIds.includes(room.id) ? 'bg-indigo-500/5' : ''}`}
                      style={{ backgroundColor: selectedIds.includes(room.id) ? 'color-mix(in srgb, var(--color-primary-fixed) 5%, var(--color-surface-container-lowest))' : 'var(--color-surface-container-lowest)', borderColor: 'var(--color-outline-variant)' }}>
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(room.id)}
                          onChange={() => handleToggleSelect(room.id)}
                          className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                        />
                      </td>
                      <td className="px-4 py-3 font-extrabold text-indigo-600 dark:text-indigo-400">{room.ma_phong}</td>
                      <td className="px-4 py-3 font-semibold" style={{ color: 'var(--color-on-surface)' }}>{room.ten_phong}</td>
                      <td className="px-4 py-3">
                        {isOccupied ? (
                          <div className="flex flex-col gap-0.5">
                            {activeTenants.map((t, idx) => (
                              <span key={t.id} className="text-sm font-bold" style={{ color: 'var(--color-on-surface)' }}>
                                {idx === 0 ? '👤 ' : '👥 '}{t.ho_ten}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-sm italic opacity-50" style={{ color: 'var(--color-on-surface-variant)' }}>{lang.rooms.no_tenant}</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-black" style={{ color: 'var(--color-on-surface)' }}>
                        {room.gia_thue_mac_dinh.toLocaleString('vi-VN')}đ
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center badge-${statusKey}`}>
                          {lang.rooms[statusKey]}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1.5">
                          <button onClick={() => setMateModal(room)} title="Thêm người ở cùng"
                            className="p-1.5 rounded-lg transition-all hover:bg-emerald-500 hover:text-white"
                            style={{ color: 'var(--color-on-surface-variant)', backgroundColor: 'var(--color-surface-container-low)' }}>
                            <span className="material-symbols-outlined text-base">person_add</span>
                          </button>
                          <button onClick={() => openEdit(room)} className="p-1.5 rounded-lg transition-all hover:bg-indigo-500 hover:text-white"
                            style={{ color: 'var(--color-on-surface-variant)', backgroundColor: 'var(--color-surface-container-low)' }}>
                            <span className="material-symbols-outlined text-base">edit</span>
                          </button>
                          <button onClick={() => setDeleteId(room.id)} className="p-1.5 rounded-lg transition-all hover:bg-red-500 hover:text-white"
                            style={{ color: 'var(--color-on-surface-variant)', backgroundColor: 'var(--color-surface-container-low)' }}>
                            <span className="material-symbols-outlined text-base">delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden space-y-3">
            {filtered.map(room => {
              const activeTenants = room.tenants?.filter(t => !t.da_roi_di) || []
              const isOccupied = activeTenants.length > 0
              const statusKey = isOccupied ? 'occupied' : 'available'

              return (
                <div key={room.id} className={`rounded-xl border shadow-ambient p-4 relative ${selectedIds.includes(room.id) ? 'border-indigo-500 ring-2 ring-indigo-500/20' : 'border-ghost'}`}
                  style={{ backgroundColor: 'var(--color-surface-container-lowest)' }}>
                  <div className="absolute top-4 left-4 z-10">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(room.id)}
                      onChange={() => handleToggleSelect(room.id)}
                      className="w-5 h-5 rounded-lg border-gray-300 text-indigo-600 focus:ring-indigo-500 shadow-sm"
                    />
                  </div>
                  <div className="flex items-center justify-between mb-3 pl-8">
                    <span className="font-bold text-indigo-600 dark:text-indigo-400 text-base">{room.ma_phong}</span>
                    <span className={`inline-flex items-center badge-${statusKey}`}>
                      {lang.rooms[statusKey]}
                    </span>
                  </div>
                  <div className="mb-4">
                    <p className="font-bold text-lg mb-1" style={{ color: 'var(--color-on-surface)' }}>{room.ten_phong}</p>
                    <div className="flex flex-col gap-1">
                      {isOccupied ? activeTenants.map(t => (
                        <span key={t.id} className="text-sm font-semibold" style={{ color: 'var(--color-on-surface)' }}>👤 {t.ho_ten}</span>
                      )) : (
                        <span className="text-xs italic opacity-60" style={{ color: 'var(--color-on-surface-variant)' }}>{lang.rooms.available}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-ghost">
                    <p className="font-bold" style={{ color: 'var(--color-on-surface)' }}>{room.gia_thue_mac_dinh.toLocaleString('vi-VN')}đ</p>
                    <div className="flex gap-2">
                      <button onClick={() => setMateModal(room)} className="p-2 rounded-lg bg-emerald-500/10 text-emerald-500"><span className="material-symbols-outlined text-sm">person_add</span></button>
                      <button onClick={() => openEdit(room)} className="p-2 rounded-lg bg-indigo-500/10 text-indigo-500"><span className="material-symbols-outlined text-sm">edit</span></button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="rounded-2xl shadow-2xl w-full max-w-md border border-ghost"
            style={{ backgroundColor: 'var(--color-surface-container-lowest)' }}>
            <div className="flex items-center justify-between px-6 py-4 border-b"
              style={{ borderColor: 'var(--color-outline-variant)' }}>
              <h3 className="font-bold font-headline" style={{ color: 'var(--color-on-surface)' }}>{editing ? lang.rooms.edit_room : lang.rooms.add_new}</h3>
              <button onClick={() => setShowModal(false)} style={{ color: 'var(--color-on-surface-variant)' }}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--color-on-surface-variant)' }}>{lang.rooms.ma_phong} *</label>
                  <input required value={form.ma_phong} onChange={e => setForm({ ...form, ma_phong: e.target.value })}
                    placeholder="P01, A202..." className={inputCls}
                    style={inputStyle} />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--color-on-surface-variant)' }}>{lang.rooms.ten_phong} *</label>
                  <input required value={form.ten_phong} onChange={e => setForm({ ...form, ten_phong: e.target.value })}
                    placeholder="Phòng 01..." className={inputCls}
                    style={inputStyle} />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--color-on-surface-variant)' }}>{lang.rooms.price} *</label>
                <input required type="number" min="0" value={form.gia_thue_mac_dinh} onChange={e => setForm({ ...form, gia_thue_mac_dinh: Number(e.target.value) })}
                  className={inputCls}
                  style={inputStyle} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--color-on-surface-variant)' }}>{lang.rooms.status}</label>
                <select value={form.trang_thai} onChange={e => setForm({ ...form, trang_thai: e.target.value as 'available' | 'occupied' })}
                  className={inputCls}
                  style={inputStyle}>
                  <option value="available">{lang.rooms.available}</option>
                  <option value="occupied">{lang.rooms.occupied}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--color-on-surface-variant)' }}>{lang.shared.description}</label>
                <textarea value={form.mo_ta ?? ''} onChange={e => setForm({ ...form, mo_ta: e.target.value })} rows={2}
                  className={`${inputCls} resize-none`}
                  style={inputStyle} />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 border rounded-xl text-sm font-semibold transition-all"
                  style={{ borderColor: 'var(--color-outline-variant)', color: 'var(--color-on-surface-variant)' }}>
                  {lang.shared.cancel}
                </button>
                <button type="submit" disabled={saving} className="flex-1 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-all disabled:opacity-60 flex items-center justify-center gap-2 shadow-md shadow-indigo-900/20">
                  {saving ? <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg> : null}
                  {editing ? lang.shared.update : lang.shared.add}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Roommate Modal */}
      {mateModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-md z-[60] flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl shadow-2xl p-6 border border-ghost animate-in fade-in zoom-in duration-200"
            style={{ backgroundColor: 'var(--color-surface-container-lowest)' }}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold font-headline" style={{ color: 'var(--color-on-surface)' }}>{lang.rooms.add_mate}</h3>
              <button onClick={() => setMateModal(null)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <p className="mb-4 text-sm" style={{ color: 'var(--color-on-surface-variant)' }}>
              {lang.tenants.room}: <span className="font-bold" style={{ color: 'var(--color-primary)' }}>{mateModal.ten_phong}</span> ({mateModal.ma_phong})
            </p>
            <form onSubmit={handleAddMate} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest mb-1.5" style={{ color: 'var(--color-on-surface-variant)' }}>{lang.tenants.name}</label>
                <input required value={mateForm.ho_ten} onChange={e => setMateForm({ ...mateForm, ho_ten: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-ghost bg-surface-lowest outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all"
                  style={{ backgroundColor: 'var(--color-surface-container-low)', color: 'var(--color-on-surface)' }} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest mb-1.5" style={{ color: 'var(--color-on-surface-variant)' }}>{lang.tenants.phone}</label>
                  <input value={mateForm.so_dien_thoai} onChange={e => setMateForm({ ...mateForm, so_dien_thoai: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-ghost bg-surface-lowest outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all"
                    style={{ backgroundColor: 'var(--color-surface-container-low)', color: 'var(--color-on-surface)' }} />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest mb-1.5" style={{ color: 'var(--color-on-surface-variant)' }}>{lang.tenants.id_card}</label>
                  <input value={mateForm.so_cccd} onChange={e => setMateForm({ ...mateForm, so_cccd: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-ghost bg-surface-lowest outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all"
                    style={{ backgroundColor: 'var(--color-surface-container-low)', color: 'var(--color-on-surface)' }} />
                </div>
              </div>
              <div className="pt-4 flex gap-3">
                <button type="button" onClick={() => setMateModal(null)}
                  className="flex-1 py-3 border border-ghost rounded-xl font-bold" style={{ color: 'var(--color-on-surface-variant)' }}>{lang.shared.cancel}</button>
                <button type="submit" disabled={addingMate}
                  className="flex-1 py-3 bg-emerald-500 text-white rounded-xl font-bold hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-50">
                  {addingMate ? lang.shared.loading : lang.shared.confirm}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm Dialog */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center border border-ghost"
            style={{ backgroundColor: 'var(--color-surface-container-lowest)' }}>
            <div className="w-12 h-12 bg-red-100 dark:bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-red-500 text-2xl">delete</span>
            </div>
            <h3 className="font-bold font-headline mb-2" style={{ color: 'var(--color-on-surface)' }}>{lang.rooms.confirm_delete}</h3>
            <p className="text-sm mb-6" style={{ color: 'var(--color-on-surface-variant)' }}>{lang.rooms.delete_warning}</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteId(null)}
                className="flex-1 py-2.5 border rounded-xl text-sm font-semibold transition-all"
                style={{ borderColor: 'var(--color-outline-variant)', color: 'var(--color-on-surface-variant)' }}>
                {lang.shared.cancel}
              </button>
              <button onClick={handleDelete} className="flex-1 py-2.5 bg-red-500 text-white rounded-xl text-sm font-semibold hover:bg-red-600 transition-all shadow-md shadow-red-900/20">{lang.shared.delete}</button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Confirm Dialog */}
      {bulkConfirm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center border border-ghost"
            style={{ backgroundColor: 'var(--color-surface-container-lowest)' }}>
            <div className="w-12 h-12 bg-red-100 dark:bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-red-500 text-2xl">warning</span>
            </div>
            <h3 className="font-bold font-headline mb-2" style={{ color: 'var(--color-on-surface)' }}>
              {bulkConfirm === 'all' ? lang.rooms.confirm_delete_all : lang.rooms.confirm_bulk_delete}
            </h3>
            <p className="text-sm mb-6" style={{ color: 'var(--color-on-surface-variant)' }}>
              {bulkConfirm === 'all'
                ? lang.rooms.all_delete_warning
                : lang.rooms.bulk_delete_warning}
            </p>
            <div className="flex gap-3">
              <button onClick={() => setBulkConfirm(null)}
                className="flex-1 py-2.5 border rounded-xl text-sm font-semibold transition-all"
                style={{ borderColor: 'var(--color-outline-variant)', color: 'var(--color-on-surface-variant)' }}>
                {lang.shared.cancel}
              </button>
              <button
                onClick={handleBulkDelete}
                disabled={deletingBulk}
                className="flex-1 py-2.5 bg-red-600 text-white rounded-xl text-sm font-semibold hover:bg-red-700 transition-all shadow-md shadow-red-900/20 disabled:opacity-50"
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
