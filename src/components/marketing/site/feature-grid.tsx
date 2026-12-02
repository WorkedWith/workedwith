export type Feature = { title: string; body: string }

/** Plain two column list with hairlines. No icons or cards. */
export function FeatureGrid({ items }: { items: Feature[] }) {
  return (
    <dl className="grid gap-x-12 border-t border-gray-200 sm:grid-cols-2">
      {items.map(f => (
        <div key={f.title} className="border-b border-gray-200 py-6">
          <dt className="text-lg font-bold text-brand-navy">{f.title}</dt>
          <dd className="mt-1.5 leading-relaxed text-gray-600">{f.body}</dd>
        </div>
      ))}
    </dl>
  )
}

export function Steps({ items }: { items: { title: string; body: string }[] }) {
  return (
    <ol className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((s, i) => (
        <li key={s.title} className="border-t-2 border-brand-navy py-5">
          <h3 className="text-base font-bold text-brand-navy">
            <span className="text-amber-600">{i + 1}.</span> {s.title}
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-gray-600">{s.body}</p>
        </li>
      ))}
    </ol>
  )
}
