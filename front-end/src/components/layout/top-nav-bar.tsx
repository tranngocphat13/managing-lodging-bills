'use client'

import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import type { User } from '@supabase/supabase-js'
import { useSidebar } from '@/hooks/useSidebar'
import { useTheme } from '@/hooks/useTheme'
import { useLanguage } from '@/hooks/useLanguage'

interface TopNavBarProps {
  title?: string
}

export function TopNavBar({ title }: TopNavBarProps) {
  const [user, setUser] = useState<User | null>(null)
  const router = useRouter()
  const supabase = createClient()
  const { toggle: toggleSidebar } = useSidebar()
  const { theme, toggleTheme } = useTheme()
  const { language, toggleLanguage, lang } = useLanguage()

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user))
  }, [supabase])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  const initials = (user?.email?.split('@')[0] ?? 'A').slice(0, 2).toUpperCase()

  return (
    <header className="glass sticky top-0 z-40 h-16 px-4 lg:px-8 flex items-center justify-between transition-colors duration-300"
      style={{ borderBottom: '1px solid color-mix(in srgb, var(--color-outline-variant) 25%, transparent)' }}>

      {/* Left */}
      <div className="flex items-center gap-3">
        {/* Mobile hamburger */}
        <button onClick={toggleSidebar}
          className="lg:hidden p-2 rounded-xl transition-all duration-200 group relative"
          aria-label={lang.topbar.notifications}>
          <span className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity"
            style={{ backgroundColor: 'var(--color-surface-container)' }} />
          <span className="material-symbols-outlined text-xl relative z-10"
            style={{ color: 'var(--color-on-surface-variant)' }}>menu</span>
        </button>

        {title && (
          <h2 className="text-base font-bold leading-tight hidden sm:block"
            style={{ fontFamily: 'var(--font-headline)', color: 'var(--color-on-surface)' }}>
            {title}
          </h2>
        )}
      </div>

      {/* Right */}
      <div className="flex items-center gap-1">

        {/* 🌙 Dark mode toggle */}
        <button onClick={toggleTheme}
          className="p-2 rounded-xl transition-all duration-200 group relative"
          aria-label={theme === 'dark' ? lang.topbar.theme_light : lang.topbar.theme_dark}
          title={theme === 'dark' ? lang.topbar.theme_light : lang.topbar.theme_dark}>
          <span className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity"
            style={{ backgroundColor: 'var(--color-surface-container)' }} />
          <span className="material-symbols-outlined text-xl relative z-10 transition-all duration-300"
            style={{ color: 'var(--color-on-surface-variant)' }}>
            {theme === 'dark' ? 'light_mode' : 'dark_mode'}
          </span>
        </button>

        {/* 🌐 Language Switcher */}
        <button onClick={toggleLanguage}
          className="p-2 h-10 w-10 rounded-xl transition-all duration-200 group relative flex items-center justify-center font-bold text-[10px]"
          aria-label={language === 'vi' ? lang.topbar.lang_en : lang.topbar.lang_vi}
          title={language === 'vi' ? lang.topbar.lang_en : lang.topbar.lang_vi}
          style={{ fontFamily: 'var(--font-headline)', color: 'var(--color-on-surface-variant)' }}>
          <span className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity"
            style={{ backgroundColor: 'var(--color-surface-container)' }} />
          <span className="relative z-10">{language === 'vi' ? 'EN' : 'VI'}</span>
        </button>

        {/* Notification bell */}
        <button className="relative p-2 rounded-xl transition-all duration-200 group"
          aria-label={lang.topbar.notifications}>
          <span className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity"
            style={{ backgroundColor: 'var(--color-surface-container)' }} />
          <span className="material-symbols-outlined text-xl relative z-10"
            style={{ color: 'var(--color-on-surface-variant)' }}>notifications</span>
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full border-2"
            style={{ backgroundColor: 'var(--color-error)', borderColor: 'var(--color-surface-container-lowest)' }} />
        </button>

        {/* Divider */}
        <div className="w-px h-6 mx-1"
          style={{ backgroundColor: 'var(--color-outline-variant)', opacity: 0.4 }} />

        {/* User pill */}
        <button onClick={handleLogout} title={lang.topbar.logout_desc}
          className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl transition-all duration-200 group relative">
          <span className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity"
            style={{ backgroundColor: 'var(--color-surface-container)' }} />
          <div className="relative z-10 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 shadow-ambient-sm"
            style={{
              background: 'linear-gradient(135deg, var(--color-primary), var(--color-tertiary))',
              color: 'var(--color-on-primary)',
              fontFamily: 'var(--font-headline)',
            }}>
            {initials}
          </div>
          <div className="hidden sm:block text-left relative z-10">
            <p className="text-xs font-bold leading-tight"
              style={{ fontFamily: 'var(--font-headline)', color: 'var(--color-on-surface)' }}>
              {user?.email?.split('@')[0] ?? 'Admin'}
            </p>
            <p className="text-[10px] leading-tight" style={{ color: 'var(--color-on-surface-variant)' }}>
              {lang.topbar.admin}
            </p>
          </div>
          <span className="material-symbols-outlined text-base hidden sm:block relative z-10"
            style={{ color: 'var(--color-on-surface-variant)' }}>expand_more</span>
        </button>
      </div>
    </header>
  )
}
