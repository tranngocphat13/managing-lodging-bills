'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useSidebar } from '@/hooks/useSidebar'
import { useLanguage } from '@/hooks/useLanguage'
import { useEffect } from 'react'

const getNavItems = (lang: any) => [
  { href: '/dashboard',  icon: 'dashboard',      label: lang.sidebar.overview },
  { href: '/rooms',      icon: 'meeting_room',   label: lang.sidebar.rooms },
  { href: '/tenants',    icon: 'group',          label: lang.sidebar.tenants },
  { href: '/services',   icon: 'bolt',           label: lang.sidebar.services },
  { href: '/meters',     icon: 'electric_meter', label: lang.sidebar.meters },
  { href: '/invoices',   icon: 'receipt_long',   label: lang.sidebar.invoices },
  { href: '/payments',   icon: 'payments',       label: lang.sidebar.payments },
  { href: '/reports',    icon: 'bar_chart',      label: lang.sidebar.reports },
  { href: '/contracts',  icon: 'description',    label: lang.sidebar.contracts },
  { href: '/settings',   icon: 'settings',       label: lang.sidebar.settings },
]

function NavContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()
  const { lang, language } = useLanguage()
  const navItems = getNavItems(lang)

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <>
      {/* Logo */}
      <div className="px-5 py-6 mb-2">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl flex items-center justify-center shadow-ambient-sm flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, var(--color-primary), var(--color-primary-container))' }}>
            <span className="material-symbols-outlined text-white text-[20px]">apartment</span>
          </div>
          <div>
            <h1 className="text-base font-extrabold leading-tight tracking-tight"
              style={{ fontFamily: 'var(--font-headline)', color: 'var(--color-on-surface)' }}>
              {lang.sidebar.brand}
            </h1>
            <p className="text-[10px] font-semibold uppercase tracking-widest mt-0.5"
              style={{ color: 'var(--color-on-surface-variant)', letterSpacing: '0.1em' }}>
              {lang.sidebar.system}
            </p>
          </div>
        </div>
      </div>

      {/* Section label */}
      <p className="px-5 mb-2 text-[10px] font-bold uppercase tracking-[0.12em]"
        style={{ color: 'var(--color-on-surface-variant)', opacity: 0.6 }}>
        {lang.sidebar.navigation}
      </p>

      {/* Nav */}
      <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto">
        {navItems.map((item, i) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
          return (
            <Link key={item.href} href={item.href}
              onClick={onNavigate}
              style={{ animationDelay: `${i * 40}ms` }}
              className="animate-fade-up flex items-center px-3 py-2.5 rounded-xl transition-all duration-200 group relative">
              {isActive && (
                <span className="absolute inset-0 rounded-xl"
                  style={{ background: 'linear-gradient(135deg, var(--color-primary), var(--color-primary-container))' }} />
              )}
              {!isActive && (
                <span className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                  style={{ backgroundColor: 'var(--color-surface-container)' }} />
              )}
              <span className="material-symbols-outlined mr-3 text-[20px] relative z-10 transition-colors duration-200"
                style={{ color: isActive ? 'white' : 'var(--color-on-surface-variant)' }}>
                {item.icon}
              </span>
              <span className="text-sm font-semibold relative z-10 transition-colors duration-200"
                style={{ fontFamily: 'var(--font-headline)', color: isActive ? 'white' : 'var(--color-on-surface-variant)' }}>
                {item.label}
              </span>
              {isActive && (
                <span className="ml-auto relative z-10 w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: 'rgba(255,255,255,0.7)' }} />
              )}
            </Link>
          )
        })}
      </nav>

      {/* Divider */}
      <div className="mx-4 my-3 h-px" style={{ backgroundColor: 'var(--color-outline-variant)', opacity: 0.3 }} />

      {/* Footer */}
      <div className="px-3 pb-6">
        <button onClick={handleLogout}
          className="w-full flex items-center px-3 py-2.5 rounded-xl transition-all duration-200 group relative">
          <span className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity"
            style={{ backgroundColor: 'color-mix(in srgb, var(--color-error) 10%, transparent)' }} />
          <span className="material-symbols-outlined mr-3 text-[20px] transition-colors group-hover:text-[color:var(--color-error)]"
            style={{ color: 'var(--color-on-surface-variant)' }}>
            logout
          </span>
          <span className="text-sm font-semibold transition-colors group-hover:text-[color:var(--color-error)]"
            style={{ fontFamily: 'var(--font-headline)', color: 'var(--color-on-surface-variant)' }}>
            {lang.sidebar.logout}
          </span>
        </button>
        <p className="mt-4 px-3 text-[10px] text-center"
          style={{ color: 'var(--color-on-surface-variant)', opacity: 0.4 }}>
          © 2024 {lang.sidebar.brand}
        </p>
      </div>
    </>
  )
}

export function Sidebar() {
  const { isOpen, close } = useSidebar()
  const { lang } = useLanguage()

  // Close on route change (ESC key too)
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [close])

  return (
    <>
      {/* ── Desktop sidebar ── */}
      <aside className="fixed left-0 top-0 h-screen w-64 hidden lg:flex flex-col z-50 transition-colors duration-300"
        style={{ backgroundColor: 'var(--color-surface-container-low)' }}>
        <NavContent />
      </aside>

      {/* ── Mobile: Backdrop overlay ── */}
      {isOpen && (
        <div className="lg:hidden fixed inset-0 z-40"
          style={{ backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}
          onClick={close}
          aria-hidden="true"
        />
      )}

      {/* ── Mobile: Slide-in drawer ── */}
      <aside
        className="lg:hidden fixed left-0 top-0 h-screen w-72 flex flex-col z-50 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
        style={{
          backgroundColor: 'var(--color-surface-container-low)',
          transform: isOpen ? 'translateX(0)' : 'translateX(-100%)',
          boxShadow: isOpen ? '4px 0 40px rgba(0,0,0,0.3)' : 'none',
        }}
        aria-label="Menu điều hướng"
      >
        {/* Close button */}
        <button onClick={close}
          className="absolute top-4 right-4 p-2 rounded-xl transition-colors group"
          style={{ color: 'var(--color-on-surface-variant)' }}
          aria-label={lang.shared.cancel}>
          <span className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity"
            style={{ backgroundColor: 'var(--color-surface-container)' }} />
          <span className="material-symbols-outlined relative z-10 text-xl">close</span>
        </button>

        <NavContent onNavigate={close} />
      </aside>
    </>
  )
}
