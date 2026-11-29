'use client'

import { animate, useInView, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { DURATION, EASE_OUT } from './motion-tokens'

interface AnimatedNumberProps {
  value: number
  format?: (n: number) => string
  className?: string
}

/** Counts up to `value` once visible. Renders the final value immediately under reduced motion. */
export function AnimatedNumber({ value, format = defaultFormat, className }: AnimatedNumberProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const isInView = useInView(ref, { once: true })
  const shouldReduce = useReducedMotion()
  const [display, setDisplay] = useState(shouldReduce ? value : 0)
  const previous = useRef(0)

  useEffect(() => {
    if (!isInView) return
    if (shouldReduce) {
      setDisplay(value)
      previous.current = value
      return
    }
    const controls = animate(previous.current, value, {
      duration: DURATION.counter,
      ease: EASE_OUT,
      onUpdate: setDisplay,
    })
    previous.current = value
    return () => controls.stop()
  }, [isInView, shouldReduce, value])

  return (
    <span ref={ref} className={className} style={{ fontVariantNumeric: 'tabular-nums' }}>
      {format(display)}
    </span>
  )
}

function defaultFormat(n: number): string {
  return Math.round(n).toLocaleString()
}
