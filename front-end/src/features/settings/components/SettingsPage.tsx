'use client'

import React, { useState, useEffect, useRef } from 'react'
import { settingsService, Settings } from '../services/settingsService'
import { useLanguage } from '@/hooks/useLanguage'
import { useToast } from '@/hooks/useToast'

export function SettingsPage() {
  const { language } = useLanguage()
  const { success, error } = useToast()
  
  const [settings, setSettings] = useState<Partial<Settings>>({
    brand_name: '',
    address: '',
    phone: '',
    website: '',
    logo_url: null
  })
  
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    loadSettings()
  }, [])

  const loadSettings = async () => {
    setLoading(true)
    try {
      const data = await settingsService.getSettings()
      if (data) setSettings(data)
    } catch (err) {
      console.error('Failed to load settings from DB:', err)
      // We keep the empty initial state so users can still type
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const updated = await settingsService.updateSettings(settings)
      if (updated) setSettings(updated)
      
      success(
        language === 'vi' ? 'Thành công' : 'Success',
        language === 'vi' ? 'Đã cập nhật thông tin cửa hàng.' : 'Store settings updated.'
      )
    } catch (err) {
      console.error(err)
      error('Error', 'Failed to update settings. Please make sure the "settings" table exists in your database.')
    } finally {
      setSaving(false)
    }
  }

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setSaving(true)
    try {
      const publicUrl = await settingsService.uploadLogo(file)
      const updated = await settingsService.updateSettings({ ...settings, logo_url: publicUrl })
      if (updated) setSettings(updated)
      
      success('Success', 'Logo uploaded successfully.')
    } catch (err) {
      console.error(err)
      error('Error', 'Failed to upload logo. Make sure "quanlynhatro" bucket exists in Supabase.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    )
  }

  return (
    <div className="p-8 max-w-4xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="mb-10">
        <h1 className="text-3xl font-black font-headline tracking-tight" style={{ color: 'var(--color-on-surface)' }}>
          {language === 'vi' ? 'Cấu hình cửa hàng' : 'Store Settings'}
        </h1>
        <p className="text-slate-500 font-medium mt-2 leading-relaxed max-w-2xl">
          {language === 'vi' 
            ? 'Quản lý thông tin thương hiệu, logo và chi tiết liên hệ hiển thị trên hoá đơn.' 
            : 'Manage brand information, logo, and contact details displayed on invoices.'}
        </p>
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Logo Section */}
        <div className="md:col-span-1">
          <div className="card-editorial aspect-square flex flex-col items-center justify-center relative overflow-hidden group cursor-pointer"
               onClick={() => fileInputRef.current?.click()}>
            {settings?.logo_url ? (
              <img src={settings.logo_url} alt="Logo" className="w-full h-full object-contain p-8" />
            ) : (
              <div className="flex flex-col items-center text-slate-400 group-hover:text-indigo-600 transition-colors">
                <span className="material-symbols-outlined text-5xl mb-2">image_search</span>
                <span className="text-xs font-black uppercase tracking-widest">{language === 'vi' ? 'Tải lên Logo' : 'Upload Logo'}</span>
              </div>
            )}
            
            <div className="absolute inset-0 bg-indigo-600/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
               <span className="material-symbols-outlined text-white bg-indigo-600 p-3 rounded-full shadow-lg">add_a_photo</span>
            </div>
            
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="image/*" 
              onChange={handleLogoUpload} 
            />
          </div>
          <p className="text-[10px] uppercase font-black text-slate-400 tracking-widest mt-4 text-center">
            {language === 'vi' ? 'Khuyên dùng ảnh PNG/SVG trong suốt' : 'Recommended: Transparent PNG/SVG'}
          </p>
        </div>

        {/* Info Section */}
        <div className="md:col-span-2 space-y-6">
          <div className="card-editorial space-y-5">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-indigo-600 uppercase tracking-widest pl-1">{language === 'vi' ? 'Tên thương hiệu' : 'Brand Name'}</label>
              <input 
                type="text" 
                className="input-editorial font-bold text-lg" 
                value={settings.brand_name || ''}
                onChange={e => setSettings({ ...settings, brand_name: e.target.value })}
                placeholder="Nexus Home"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-indigo-600 uppercase tracking-widest pl-1">{language === 'vi' ? 'Địa chỉ' : 'Address'}</label>
              <input 
                type="text" 
                className="input-editorial font-bold" 
                value={settings.address || ''}
                onChange={e => setSettings({ ...settings, address: e.target.value })}
                placeholder="123 Nguyen Trai, Ha Noi"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-indigo-600 uppercase tracking-widest pl-1">{language === 'vi' ? 'Số điện thoại' : 'Phone'}</label>
                <input 
                  type="text" 
                  className="input-editorial font-bold" 
                  value={settings.phone || ''}
                  onChange={e => setSettings({ ...settings, phone: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-indigo-600 uppercase tracking-widest pl-1">Website</label>
                <input 
                  type="text" 
                  className="input-editorial font-bold" 
                  value={settings.website || ''}
                  onChange={e => setSettings({ ...settings, website: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-4">
             <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-3 px-10 py-4 bg-indigo-600 text-white rounded-2xl font-black text-sm hover:bg-indigo-700 transition-all shadow-[0_20px_50px_rgba(79,70,229,0.3)] hover:-translate-y-1 active:scale-95 disabled:opacity-50"
             >
               {saving ? (
                 <div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin"></div>
               ) : (
                 <span className="material-symbols-outlined text-xl">save</span>
               )}
               {language === 'vi' ? 'LƯU THAY ĐỔI' : 'SAVE CHANGES'}
             </button>
          </div>
        </div>
      </form>
    </div>
  )
}

export default SettingsPage