'use client'

import { useToast, type Toast, type ToastVariant } from '@/hooks/useToast'

// ─── Config per variant ─────────────────────────────────────────────────
const VARIANT_CONFIG: Record<ToastVariant, {
  icon: string
  iconColor: string
  iconBg: string
  progressColor: string
  borderColor: string
}> = {
  success: {
    icon: 'check_circle',
    iconColor: 'var(--color-secondary)',
    iconBg: 'color-mix(in srgb, var(--color-secondary-container) 40%, transparent)',
    progressColor: 'var(--color-secondary)',
    borderColor: 'color-mix(in srgb, var(--color-secondary) 20%, transparent)',
  },
  error: {
    icon: 'error',
    iconColor: 'var(--color-error)',
    iconBg: 'var(--color-error-container)',
    progressColor: 'var(--color-error)',
    borderColor: 'color-mix(in srgb, var(--color-error) 20%, transparent)',
  },
  warning: {
    icon: 'warning',
    iconColor: '#b45309',
    iconBg: '#fef3c7',
    progressColor: '#f59e0b',
    borderColor: '#fde68a',
  },
  info: {
    icon: 'info',
    iconColor: 'var(--color-primary)',
    iconBg: 'color-mix(in srgb, var(--color-primary-fixed) 60%, transparent)',
    progressColor: 'var(--color-primary)',
    borderColor: 'color-mix(in srgb, var(--color-primary) 20%, transparent)',
  },
}

// ─── Single Toast ───────────────────────────────────────────────────────
function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: (id: string) => void }) {
  const cfg = VARIANT_CONFIG[toast.variant]

  return (
    <div
      role="alert"
      aria-live="polite"
      style={{
        animation: 'toast-in 0.35s cubic-bezier(0.34, 1.56, 0.64, 1) both',
        backgroundColor: 'var(--color-surface-container-lowest)',
        border: `1px solid ${cfg.borderColor}`,
        borderRadius: '0.875rem',
        boxShadow: '0 8px 32px color-mix(in srgb, var(--color-on-surface) 10%, transparent)',
        overflow: 'hidden',
        width: '360px',
        maxWidth: 'calc(100vw - 2rem)',
      }}
    >
      {/* Progress bar — auto-dismiss timer visualization */}
      <div
        style={{
          height: '3px',
          background: cfg.progressColor,
          animation: `toast-progress ${toast.duration ?? 4000}ms linear forwards`,
          transformOrigin: 'left',
        }}
      />

      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', padding: '0.875rem 1rem' }}>
        {/* Icon */}
        <div style={{
          width: '2rem', height: '2rem', borderRadius: '9999px',
          backgroundColor: cfg.iconBg,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
        }}>
          <span className="material-symbols-outlined" style={{ color: cfg.iconColor, fontSize: '18px' }}>
            {cfg.icon}
          </span>
        </div>

        {/* Content */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{
            fontFamily: 'var(--font-headline)', fontWeight: 700,
            fontSize: '0.875rem', color: 'var(--color-on-surface)',
            lineHeight: 1.4,
          }}>
            {toast.title}
          </p>
          {toast.description && (
            <p style={{
              fontSize: '0.8125rem', color: 'var(--color-on-surface-variant)',
              marginTop: '0.2rem', lineHeight: 1.4,
            }}>
              {toast.description}
            </p>
          )}
        </div>

        {/* Dismiss */}
        <button
          onClick={() => onDismiss(toast.id)}
          style={{
            flexShrink: 0, padding: '0.2rem', borderRadius: '0.375rem',
            color: 'var(--color-on-surface-variant)', opacity: 0.6,
            cursor: 'pointer', background: 'none', border: 'none',
            transition: 'opacity 0.15s',
          }}
          onMouseEnter={e => (e.currentTarget.style.opacity = '1')}
          onMouseLeave={e => (e.currentTarget.style.opacity = '0.6')}
          aria-label="Đóng"
        >
          <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>close</span>
        </button>
      </div>
    </div>
  )
}

// ─── Toaster (place in layout) ─────────────────────────────────────────
export function Toaster() {
  const { toasts, dismiss } = useToast()

  return (
    <>
      {/* Keyframes injected once */}
      <style>{`
        @keyframes toast-in {
          from { opacity: 0; transform: translateX(calc(100% + 1rem)); }
          to   { opacity: 1; transform: translateX(0); }
        }
        @keyframes toast-progress {
          from { transform: scaleX(1); }
          to   { transform: scaleX(0); }
        }
      `}</style>

      {/* Container — fixed top-right */}
      <div
        role="region"
        aria-label="Thông báo"
        style={{
          position: 'fixed', top: '1.25rem', right: '1.25rem',
          zIndex: 9999,
          display: 'flex', flexDirection: 'column', gap: '0.625rem',
          pointerEvents: 'none',
        }}
      >
        {toasts.map(toast => (
          <div key={toast.id} style={{ pointerEvents: 'auto' }}>
            <ToastItem toast={toast} onDismiss={dismiss} />
          </div>
        ))}
      </div>
    </>
  )
}
