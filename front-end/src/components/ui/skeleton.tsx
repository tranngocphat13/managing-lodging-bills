'use client'

import React from 'react'

// ─── Shimmer CSS injected once ────────────────────────────────────────
const shimmerStyle = `
  @keyframes skeleton-shimmer {
    0%   { background-position: -400px 0; }
    100% { background-position: 400px 0; }
  }
  .skeleton-shimmer {
    background: linear-gradient(
      90deg,
      var(--color-surface-container) 25%,
      var(--color-surface-container-low) 50%,
      var(--color-surface-container) 75%
    );
    background-size: 800px 100%;
    animation: skeleton-shimmer 1.5s ease-in-out infinite;
    border-radius: 0.5rem;
  }
`

let shimmerInjected = false

function ensureShimmer() {
  if (typeof document === 'undefined' || shimmerInjected) return
  shimmerInjected = true
  const style = document.createElement('style')
  style.textContent = shimmerStyle
  document.head.appendChild(style)
}

// ─── Base Skeleton block ──────────────────────────────────────────────
interface SkeletonProps {
  width?: string
  height?: string
  className?: string
  rounded?: string
  style?: React.CSSProperties
}

export function Skeleton({ width = '100%', height = '1rem', className = '', rounded = '0.5rem', style }: SkeletonProps) {
  if (typeof window !== 'undefined') ensureShimmer()
  return (
    <div
      className={`skeleton-shimmer ${className}`}
      style={{ width, height, borderRadius: rounded, flexShrink: 0, ...style }}
      aria-hidden="true"
    />
  )
}

// ─── Pre-built Skeleton: Dashboard Metric Card ────────────────────────
export function SkeletonMetricCard() {
  if (typeof window !== 'undefined') ensureShimmer()
  return (
    <div
      className="skeleton-shimmer"
      style={{
        borderRadius: '1rem',
        padding: '1.5rem',
        backgroundColor: 'var(--color-surface-container-lowest)',
        display: 'flex', flexDirection: 'column', gap: '0.75rem',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Skeleton width="2.5rem" height="2.5rem" rounded="0.75rem" />
        <Skeleton width="4rem" height="1.25rem" rounded="9999px" />
      </div>
      <Skeleton width="60%" height="0.75rem" />
      <Skeleton width="50%" height="2.25rem" rounded="0.5rem" />
    </div>
  )
}

// ─── Pre-built Skeleton: Hero Card ────────────────────────────────────
export function SkeletonHeroCard() {
  if (typeof window !== 'undefined') ensureShimmer()
  return (
    <div
      className="skeleton-shimmer"
      style={{
        borderRadius: '1rem',
        padding: '1.75rem',
        minHeight: '14rem',
        display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1rem',
      }}
    >
      <Skeleton width="55%" height="0.75rem" />
      <Skeleton width="35%" height="3.5rem" rounded="0.5rem" />
      <div>
        <Skeleton width="100%" height="0.375rem" rounded="9999px" style={{ marginBottom: '1rem' }} />
        <div style={{ display: 'flex', gap: '1.5rem' }}>
          {[1, 2, 3].map(i => (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
              <Skeleton width="2.5rem" height="1.5rem" />
              <Skeleton width="3.5rem" height="0.65rem" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ─── Pre-built Skeleton: Table Row ───────────────────────────────────
export function SkeletonTableRow({ cols = 5 }: { cols?: number }) {
  if (typeof window !== 'undefined') ensureShimmer()
  const widths = ['8rem', '10rem', '6rem', '5rem', '5rem']
  return (
    <tr style={{ borderBottom: '1px solid var(--color-surface-container)' }}>
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} style={{ padding: '0.875rem 1rem' }}>
          <Skeleton width={widths[i] ?? '6rem'} height="0.875rem" />
        </td>
      ))}
    </tr>
  )
}

// ─── Pre-built Skeleton: List Card (mobile) ──────────────────────────
export function SkeletonListCard() {
  if (typeof window !== 'undefined') ensureShimmer()
  return (
    <div
      style={{
        backgroundColor: 'var(--color-surface-container-lowest)',
        borderRadius: '0.875rem',
        padding: '1rem',
        display: 'flex', flexDirection: 'column', gap: '0.625rem',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <Skeleton width="5rem" height="1rem" />
        <Skeleton width="4rem" height="1rem" rounded="9999px" />
      </div>
      <Skeleton width="75%" height="0.875rem" />
      <Skeleton width="50%" height="0.75rem" />
    </div>
  )
}

// ─── Pre-built Skeleton: Quick Action button ──────────────────────────
export function SkeletonActionButton() {
  if (typeof window !== 'undefined') ensureShimmer()
  return (
    <Skeleton width="100%" height="3.125rem" rounded="0.75rem" />
  )
}
