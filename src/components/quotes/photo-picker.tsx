'use client'

import { useRef, useState, useTransition } from 'react'
import { uploadSitePhoto } from '@/actions/quotes'
import { shrinkPhoto } from '@/lib/images/shrink'

/** Add photos from the camera or the phone's gallery. Shared by quotes, stages and variations. */
export function PhotoPicker({ paths, previews, onChange, folder, max = 10, label = 'Add photos' }: {
  paths: string[]
  previews?: Record<string, string>
  onChange: (paths: string[], previews: Record<string, string>) => void
  folder: string
  max?: number
  label?: string
}) {
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const local = previews ?? {}

  function pick(files: FileList | null) {
    if (!files?.length) return
    setError(null)
    start(async () => {
      let next = [...paths]
      const nextPreviews = { ...local }
      for (const f of Array.from(files).slice(0, max - paths.length)) {
        const fd = new FormData()
        fd.set('file', await shrinkPhoto(f))
        fd.set('folder', folder)
        const r = await uploadSitePhoto(fd)
        if (r.ok && r.data) {
          next = [...next, r.data.path]
          nextPreviews[r.data.path] = URL.createObjectURL(f)
        } else if (!r.ok) setError(r.error)
      }
      onChange(next, nextPreviews)
    })
  }

  // Compact: small square thumbnails in a row with a small add tile, so photos never take over a form
  return (
    <div>
      <input ref={input} type="file" accept="image/*" multiple className="hidden" onChange={e => pick(e.target.files)} />
      {paths.length === 0 ? (
        <button type="button" onClick={() => input.current?.click()} disabled={pending}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-gray-300 bg-white px-3 text-sm font-medium text-brand-navy disabled:opacity-50">
          <span aria-hidden>📷</span>{pending ? 'Uploading…' : label}
        </button>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {paths.map(p => (
            <li key={p} className="relative h-14 w-14 overflow-hidden rounded-lg bg-gray-100">
              {local[p] && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={local[p]} alt="" className="h-full w-full object-cover" />
              )}
              <button type="button" onClick={() => onChange(paths.filter(x => x !== p), local)} aria-label="Remove photo" className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-[10px] text-white">✕</button>
            </li>
          ))}
          {paths.length < max && (
            <li>
              <button type="button" onClick={() => input.current?.click()} disabled={pending} aria-label={label}
                className="flex h-14 w-14 flex-col items-center justify-center rounded-lg border border-dashed border-gray-300 text-[11px] font-medium text-gray-600 disabled:opacity-50">
                <span aria-hidden className="text-base">{pending ? '…' : '+'}</span>{pending ? 'Adding' : 'Add'}
              </button>
            </li>
          )}
        </ul>
      )}
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  )
}
