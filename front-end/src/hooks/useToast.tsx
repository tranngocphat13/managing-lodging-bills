'use client'

import React, { createContext, useCallback, useContext, useReducer, useRef } from 'react'

// ─── Types ─────────────────────────────────────────────────────────────
export type ToastVariant = 'success' | 'error' | 'warning' | 'info'

export interface Toast {
  id: string
  title: string
  description?: string
  variant: ToastVariant
  duration?: number
}

type Action =
  | { type: 'ADD'; toast: Toast }
  | { type: 'REMOVE'; id: string }

// ─── Reducer ────────────────────────────────────────────────────────────
function reducer(state: Toast[], action: Action): Toast[] {
  switch (action.type) {
    case 'ADD':
      return [action.toast, ...state].slice(0, 5) // max 5 toasts
    case 'REMOVE':
      return state.filter(t => t.id !== action.id)
    default:
      return state
  }
}

// ─── Context ────────────────────────────────────────────────────────────
interface ToastContextValue {
  toasts: Toast[]
  toast: (opts: Omit<Toast, 'id'>) => void
  dismiss: (id: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

// ─── Provider ───────────────────────────────────────────────────────────
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, dispatch] = useReducer(reducer, [])
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())

  const dismiss = useCallback((id: string) => {
    dispatch({ type: 'REMOVE', id })
    const t = timers.current.get(id)
    if (t) { clearTimeout(t); timers.current.delete(id) }
  }, [])

  const toast = useCallback((opts: Omit<Toast, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`
    dispatch({ type: 'ADD', toast: { ...opts, id } })
    const duration = opts.duration ?? 4000
    const timer = setTimeout(() => dismiss(id), duration)
    timers.current.set(id, timer)
  }, [dismiss])

  return (
    <ToastContext.Provider value={{ toasts, toast, dismiss }}>
      {children}
    </ToastContext.Provider>
  )
}

// ─── Hook ───────────────────────────────────────────────────────────────
export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')

  return {
    toast: ctx.toast,
    success: (title: string, description?: string) =>
      ctx.toast({ variant: 'success', title, description }),
    error: (title: string, description?: string) =>
      ctx.toast({ variant: 'error', title, description }),
    warning: (title: string, description?: string) =>
      ctx.toast({ variant: 'warning', title, description }),
    info: (title: string, description?: string) =>
      ctx.toast({ variant: 'info', title, description }),
    dismiss: ctx.dismiss,
    toasts: ctx.toasts,
  }
}
