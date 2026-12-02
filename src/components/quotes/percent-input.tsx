'use client'

import { useEffect, useState } from 'react'

/** A percentage box with the % sign shown, that lets you type decimals like 12.5 without jumping. */
export function PercentInput({ value, onChange, id, label, className = '' }: {
  value: number
  onChange: (v: number) => void
  id?: string
  label?: string
  className?: string
}) {
  const fmt = (v: number) => (v ? String(Math.round(v * 10) / 10) : '')
  const [text, setText] = useState(fmt(value))
  const [focused, setFocused] = useState(false)
  useEffect(() => { if (!focused) setText(fmt(value)) }, [value, focused])
  return (
    <div className={`relative ${className}`}>
      <input
        id={id}
        aria-label={label}
        inputMode="decimal"
        placeholder="0"
        value={text}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={e => {
          const clean = e.target.value.replace(/[^\d.]/g, '')
          setText(clean)
          const v = Number(clean)
          onChange(Number.isFinite(v) ? Math.min(100, v) : 0)
        }}
        className="block min-h-[48px] w-full rounded-xl border border-gray-300 bg-white pl-3 pr-8 text-right text-base tabular-nums focus:border-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-navy/20"
      />
      <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-base text-gray-500">%</span>
    </div>
  )
}
