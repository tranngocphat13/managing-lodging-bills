'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
  const router = useRouter()
  const supabase = createClient()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    const { error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      setError('Email hoặc mật khẩu không đúng. Vui lòng thử lại.')
    } else {
      router.push('/dashboard')
      router.refresh()
    }
    setLoading(false)
  }

  return (
    <div
      className="min-h-screen flex"
      style={{ backgroundColor: 'var(--color-surface)' }}
    >
      {/* ─── Left: Branding panel ─── */}
      <div
        className="hidden lg:flex flex-col justify-between w-[45%] p-14 relative overflow-hidden"
        style={{
          background: 'linear-gradient(155deg, var(--color-primary) 0%, var(--color-primary-container) 55%, var(--color-tertiary) 100%)',
        }}
      >
        {/* Decorative blobs */}
        <div
          className="absolute -top-24 -left-24 w-96 h-96 rounded-full blur-3xl opacity-30"
          style={{ backgroundColor: 'var(--color-tertiary-fixed-dim)' }}
        />
        <div
          className="absolute bottom-0 right-0 w-80 h-80 rounded-full blur-3xl opacity-20"
          style={{ backgroundColor: 'var(--color-secondary-container)' }}
        />

        {/* Logo mark */}
        <div className="relative z-10">
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center"
            style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}
          >
            <span className="material-symbols-outlined text-white text-2xl">apartment</span>
          </div>
          <p
            className="mt-4 text-white/80 text-sm font-medium tracking-wide uppercase"
            style={{ fontFamily: 'var(--font-label)', letterSpacing: '0.1em' }}
          >
            Quản Lý Trọ
          </p>
        </div>

        {/* Hero text */}
        <div className="relative z-10">
          <h1
            className="text-5xl font-black text-white leading-tight"
            style={{ fontFamily: 'var(--font-headline)', letterSpacing: '-0.02em' }}
          >
            Quản lý<br />nhà trọ<br />thông minh.
          </h1>
          <p className="mt-4 text-white/70 text-base leading-relaxed max-w-xs">
            Theo dõi phòng, khách thuê, điện nước và hoá đơn — tất cả trong một nơi duy nhất.
          </p>
        </div>

        {/* Stats row */}
        <div className="relative z-10 grid grid-cols-3 gap-4">
          {[
            { value: '100%', label: 'Bảo mật' },
            { value: '24/7', label: 'Hoạt động' },
            { value: '∞', label: 'Phòng trọ' },
          ].map(s => (
            <div key={s.label}>
              <p
                className="text-2xl font-black text-white"
                style={{ fontFamily: 'var(--font-headline)' }}
              >
                {s.value}
              </p>
              <p className="text-xs text-white/60 mt-0.5" style={{ fontFamily: 'var(--font-label)' }}>
                {s.label}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* ─── Right: Login form ─── */}
      <div className="flex-1 flex items-center justify-center p-8 lg:p-16">
        <div className="w-full max-w-sm animate-fade-up">

          {/* Mobile logo */}
          <div className="flex items-center gap-3 mb-10 lg:hidden">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, var(--color-primary), var(--color-primary-container))' }}
            >
              <span className="material-symbols-outlined text-white text-xl">apartment</span>
            </div>
            <h1
              className="text-xl font-black"
              style={{ fontFamily: 'var(--font-headline)', color: 'var(--color-on-surface)' }}
            >
              Quản Lý Trọ
            </h1>
          </div>

          {/* Heading */}
          <div className="mb-8">
            <h2
              className="text-3xl font-extrabold leading-tight"
              style={{ fontFamily: 'var(--font-headline)', color: 'var(--color-on-surface)', letterSpacing: '-0.02em' }}
            >
              Chào mừng trở lại
            </h2>
            <p
              className="mt-2 text-sm"
              style={{ color: 'var(--color-on-surface-variant)' }}
            >
              Đăng nhập để tiếp tục quản lý hệ thống.
            </p>
          </div>

          {/* Error */}
          {error && (
            <div
              className="mb-6 flex items-center gap-2 px-4 py-3 rounded-xl text-sm"
              style={{
                backgroundColor: 'var(--color-error-container)',
                color: 'var(--color-on-error-container)',
              }}
            >
              <span className="material-symbols-outlined text-base flex-shrink-0">error_outline</span>
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            {/* Email */}
            <div>
              <label
                className="block text-xs font-bold uppercase tracking-wider mb-2"
                style={{ fontFamily: 'var(--font-label)', color: 'var(--color-on-surface-variant)', letterSpacing: '0.08em' }}
              >
                Email
              </label>
               <div className="relative">
                <span
                  className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-[18px]"
                  style={{ color: 'var(--color-on-surface-variant)', opacity: 0.6 }}
                >
                  mail
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                  placeholder="admin@nhatro.com"
                  className="input-editorial !pl-12"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label
                className="block text-xs font-bold uppercase tracking-wider mb-2"
                style={{ fontFamily: 'var(--font-label)', color: 'var(--color-on-surface-variant)', letterSpacing: '0.08em' }}
              >
                Mật khẩu
              </label>
               <div className="relative">
                <span
                  className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-[18px]"
                  style={{ color: 'var(--color-on-surface-variant)', opacity: 0.6 }}
                >
                  lock
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  className="input-editorial !pl-12 pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(v => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 transition-opacity hover:opacity-100 opacity-60"
                  style={{ color: 'var(--color-on-surface-variant)' }}
                >
                  <span className="material-symbols-outlined text-[18px]">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="btn-primary-gradient w-full py-3.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 mt-2 disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none"
              style={{ fontFamily: 'var(--font-headline)' }}
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Đang đăng nhập...
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-base">login</span>
                  Đăng nhập
                </>
              )}
            </button>
          </form>

          {/* Footer */}
          <p
            className="mt-10 text-center text-xs"
            style={{ color: 'var(--color-on-surface-variant)', opacity: 0.5 }}
          >
            © 2024 Hệ thống Quản lý Nhà trọ
          </p>
        </div>
      </div>
    </div>
  )
}
