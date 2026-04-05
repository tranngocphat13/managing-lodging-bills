'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import { useCountUp } from '@/hooks/useCountUp'
import { SkeletonHeroCard, SkeletonMetricCard, SkeletonActionButton } from '@/components/ui/skeleton'
import { RevenueChart } from './RevenueChart'
import { useLanguage } from '@/hooks/useLanguage'

const fmt = (n: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(n)

// ─── Animated currency display ──────────────────────────────────────
function AnimatedCurrency({ value, enabled }: { value: number; enabled: boolean }) {
  const animated = useCountUp(value, 1400, enabled)
  return <>{fmt(animated)}</>
}

function AnimatedNumber({ value, enabled, suffix = '' }: { value: number; enabled: boolean; suffix?: string }) {
  const animated = useCountUp(value, 1000, enabled)
  return <>{animated}{suffix}</>
}

// ─── Main component ─────────────────────────────────────────────────
export function DashboardOverview() {
  const supabase = createClient()
  const { lang, language } = useLanguage()
  const [stats, setStats] = useState({
    totalRooms: 0, occupied: 0, available: 0,
    tenants: 0, unpaidInvoices: 0, unpaidAmount: 0, paidThisMonth: 0,
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      const thisMonth = new Date()
      const monthStr = `${thisMonth.getFullYear()}-${String(thisMonth.getMonth() + 1).padStart(2, '0')}-01`
      const [{ data: rooms }, { data: tenants }, { data: invoices }] = await Promise.all([
        supabase.from('rooms').select('id, trang_thai'),
        supabase.from('tenants').select('id, da_roi_di'),
        supabase.from('invoices').select('tong_tien, trang_thai, thang_nam'),
      ])
      const unpaid = (invoices ?? []).filter(i => i.trang_thai === 'unpaid')
      const paidThisMonth = (invoices ?? []).filter(i => i.trang_thai === 'paid' && i.thang_nam === monthStr)
      setStats({
        totalRooms:     rooms?.length ?? 0,
        occupied:       rooms?.filter(r => r.trang_thai === 'occupied').length ?? 0,
        available:      rooms?.filter(r => r.trang_thai === 'available').length ?? 0,
        tenants:        tenants?.filter(t => !t.da_roi_di).length ?? 0,
        unpaidInvoices: unpaid.length,
        unpaidAmount:   unpaid.reduce((s, i) => s + (i.tong_tien ?? 0), 0),
        paidThisMonth:  paidThisMonth.reduce((s, i) => s + (i.tong_tien ?? 0), 0),
      })
      setLoading(false)
    }
    fetchData()
  }, [supabase])

  const occupancyPct = stats.totalRooms > 0
    ? Math.round((stats.occupied / stats.totalRooms) * 100)
    : 0

  const ready = !loading

  return (
    <div className="p-6 lg:p-10 space-y-10 animate-fade-up">

      {/* ── Page Header ── */}
      <div className="flex items-end justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] mb-1"
            style={{ color: 'var(--color-primary)', fontFamily: 'var(--font-label)' }}>
            {language === 'vi' ? 'Tổng quan hệ thống' : 'System Overview'}
          </p>
          <h2 className="text-3xl font-extrabold leading-tight"
            style={{ fontFamily: 'var(--font-headline)', color: 'var(--color-on-surface)', letterSpacing: '-0.02em' }}>
            {language === 'vi' ? 'Tình hình hôm nay' : 'Daily Status'}
          </h2>
          <p className="text-sm mt-1" style={{ color: 'var(--color-on-surface-variant)' }}>
            {new Date().toLocaleDateString(language === 'vi' ? 'vi-VN' : 'en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
        <Link href="/invoices"
          className="btn-primary-gradient hidden sm:flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold"
          style={{ fontFamily: 'var(--font-headline)' }}>
          <span className="material-symbols-outlined text-base">auto_awesome</span>
          {lang.dashboard.create_invoice}
        </Link>
      </div>

      {/* ── Content ── */}
      {loading ? (
        /* ── SKELETON STATE ── */
        <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <SkeletonHeroCard />
            <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <SkeletonMetricCard />
              <SkeletonMetricCard />
              <SkeletonMetricCard />
            </div>
          </div>
          <div>
            <div className="w-32 h-3 rounded mb-4"
              style={{ backgroundColor: 'var(--color-surface-container)', animation: 'skeleton-shimmer 1.5s ease-in-out infinite' }} />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[1,2,3,4].map(i => <SkeletonActionButton key={i} />)}
            </div>
          </div>
        </>
      ) : (
        /* ── DATA STATE ── */
        <>
          {/* Row 1: Asymmetric editorial grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

            {/* Hero: Occupancy */}
            <div className="lg:col-span-1 rounded-2xl p-7 relative overflow-hidden"
              style={{ background: 'linear-gradient(135deg, var(--color-primary) 0%, var(--color-primary-container) 100%)' }}>
              <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full opacity-20"
                style={{ backgroundColor: 'var(--color-tertiary)' }} />
              <p className="text-white/70 text-[11px] font-bold uppercase tracking-widest"
                style={{ fontFamily: 'var(--font-label)' }}>
                {language === 'vi' ? 'Công suất chiếm dụng' : 'Occupancy Rate'}
              </p>
              <p className="text-6xl font-black text-white mt-2 leading-none"
                style={{ fontFamily: 'var(--font-headline)', letterSpacing: '-0.03em' }}>
                <AnimatedNumber value={occupancyPct} enabled={ready} suffix="%" />
              </p>

              {/* Progress bar */}
              <div className="mt-5 h-1.5 rounded-full" style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}>
                <div className="h-full rounded-full transition-all duration-1000"
                  style={{ width: `${occupancyPct}%`, backgroundColor: 'rgba(255,255,255,0.85)' }} />
              </div>

              <div className="mt-4 flex items-center gap-4">
                {[
                  { val: stats.occupied, label: lang.dashboard.occupied },
                  { val: stats.available, label: lang.dashboard.available },
                  { val: stats.totalRooms, label: language === 'vi' ? 'Tổng phòng' : 'Total Rooms' },
                ].map((item, i) => (
                  <div key={item.label} className="flex items-stretch gap-4">
                    {i > 0 && <div className="w-px" style={{ backgroundColor: 'rgba(255,255,255,0.2)' }} />}
                    <div>
                      <p className="text-white text-xl font-black" style={{ fontFamily: 'var(--font-headline)' }}>
                        <AnimatedNumber value={item.val} enabled={ready} />
                      </p>
                      <p className="text-white/60 text-xs">{item.label}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Side cards */}
            <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-5">

              {/* Revenue this month */}
              <div className="card-editorial flex flex-col justify-between">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-2.5 rounded-xl"
                    style={{ backgroundColor: 'color-mix(in srgb, var(--color-secondary-container) 30%, transparent)' }}>
                    <span className="material-symbols-outlined text-[20px]" style={{ color: 'var(--color-secondary)' }}>payments</span>
                  </div>
                  <span className="badge-paid">Tháng này</span>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--color-on-surface-variant)', fontFamily: 'var(--font-label)' }}>
                    {lang.dashboard.paid_this_month}
                  </p>
                  <p className="text-2xl font-black mt-1 leading-tight"
                    style={{ fontFamily: 'var(--font-headline)', color: 'var(--color-on-surface)', letterSpacing: '-0.02em' }}>
                    <AnimatedCurrency value={stats.paidThisMonth} enabled={ready} />
                  </p>
                </div>
              </div>

              {/* Outstanding debt */}
              <div className="card-editorial flex flex-col justify-between">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-2.5 rounded-xl" style={{ backgroundColor: 'var(--color-error-container)' }}>
                    <span className="material-symbols-outlined text-[20px]" style={{ color: 'var(--color-on-error-container)' }}>receipt_long</span>
                  </div>
                  <span className="badge-unpaid">
                    <AnimatedNumber value={stats.unpaidInvoices} enabled={ready} /> {language === 'vi' ? 'hoá đơn' : 'invoices'}
                  </span>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--color-on-surface-variant)', fontFamily: 'var(--font-label)' }}>
                    {language === 'vi' ? 'Tổng nợ chưa thu' : 'Outstanding Debt'}
                  </p>
                  <p className="text-2xl font-black mt-1 leading-tight"
                    style={{ fontFamily: 'var(--font-headline)', color: 'var(--color-error)', letterSpacing: '-0.02em' }}>
                    <AnimatedCurrency value={stats.unpaidAmount} enabled={ready} />
                  </p>
                </div>
              </div>

              {/* Tenants */}
              <div className="card-editorial flex items-center gap-4 sm:col-span-2">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0"
                  style={{ background: 'linear-gradient(135deg, var(--color-tertiary), var(--color-primary-container))' }}>
                  <span className="material-symbols-outlined text-white text-xl">group</span>
                </div>
                <div className="flex-1">
                  <p className="text-xs font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--color-on-surface-variant)', fontFamily: 'var(--font-label)' }}>
                    {language === 'vi' ? 'Khách đang thuê trọ' : 'Active tenants'}
                  </p>
                  <p className="text-4xl font-black leading-tight"
                    style={{ fontFamily: 'var(--font-headline)', color: 'var(--color-on-surface)', letterSpacing: '-0.03em' }}>
                    <AnimatedNumber value={stats.tenants} enabled={ready} />
                    <span className="text-lg font-medium ml-1" style={{ color: 'var(--color-on-surface-variant)' }}>{language === 'vi' ? 'người' : 'people'}</span>
                  </p>
                </div>
                <Link href="/tenants"
                  className="hidden sm:flex items-center gap-1 text-sm font-semibold transition-colors"
                  style={{ color: 'var(--color-primary)', fontFamily: 'var(--font-headline)' }}>
                  {language === 'vi' ? 'Xem tất cả' : 'View all'}
                  <span className="material-symbols-outlined text-base">chevron_right</span>
                </Link>
              </div>
            </div>
          </div>

          {/* ── Quick Actions ── */}
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] mb-4"
              style={{ color: 'var(--color-on-surface-variant)', fontFamily: 'var(--font-label)', opacity: 0.7 }}>
              {lang.dashboard.quick_actions}
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { href: '/rooms',   icon: 'add_home',       label: lang.dashboard.add_room,   accent: 'var(--color-primary)' },
                { href: '/tenants', icon: 'person_add',     label: lang.dashboard.add_tenant, accent: 'var(--color-tertiary)' },
                { href: '/meters',  icon: 'electric_meter', label: lang.dashboard.input_meter, accent: 'var(--color-secondary)' },
                { href: '/invoices',icon: 'auto_awesome',   label: lang.dashboard.create_invoice, accent: 'var(--color-primary-container)' },
              ].map((item, i) => (
                <Link key={item.href} href={item.href}
                  className="group flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all duration-200 relative overflow-hidden"
                  style={{ backgroundColor: 'var(--color-surface-container-lowest)', animationDelay: `${i * 60}ms` }}>
                  <span className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                    style={{ backgroundColor: 'var(--color-surface-container-low)' }} />
                  <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 relative z-10 transition-transform group-hover:scale-110 duration-200"
                    style={{ backgroundColor: `color-mix(in srgb, ${item.accent} 15%, transparent)` }}>
                    <span className="material-symbols-outlined text-base" style={{ color: item.accent }}>{item.icon}</span>
                  </div>
                  <span className="text-sm font-semibold relative z-10"
                    style={{ fontFamily: 'var(--font-headline)', color: 'var(--color-on-surface)' }}>
                    {item.label}
                  </span>
                  <span className="material-symbols-outlined text-base ml-auto relative z-10 opacity-0 group-hover:opacity-100 transition-all duration-200 -translate-x-1 group-hover:translate-x-0"
                    style={{ color: 'var(--color-on-surface-variant)' }}>
                    chevron_right
                  </span>
                </Link>
              ))}
            </div>
          </div>

          {/* ── Revenue Chart ── */}
          <RevenueChart />
        </>
      )}
    </div>
  )
}
