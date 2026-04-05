import { useEffect, useRef, useState } from 'react'

/**
 * Animates a number from 0 → target over `duration` ms.
 * Eases out (decelerates at the end) for a premium feel.
 */
export function useCountUp(target: number, duration = 1200, enabled = true) {
  const [value, setValue] = useState(0)
  const rafRef = useRef<number | null>(null)
  const startRef = useRef<number | null>(null)

  useEffect(() => {
    if (!enabled || target === 0) {
      setValue(target)
      return
    }

    // Ease-out quad
    const easeOut = (t: number) => 1 - (1 - t) * (1 - t)

    const animate = (timestamp: number) => {
      if (startRef.current === null) startRef.current = timestamp
      const elapsed = timestamp - startRef.current
      const progress = Math.min(elapsed / duration, 1)
      setValue(Math.round(easeOut(progress) * target))

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(animate)
      }
    }

    rafRef.current = requestAnimationFrame(animate)

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      startRef.current = null
    }
  }, [target, duration, enabled])

  return value
}
