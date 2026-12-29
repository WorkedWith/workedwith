/** Illustration of the app on a phone: a client's record and an approved extra. Example data only. */
export function AppPreview() {
  const ratings: [string, string][] = [
    ['Prompt payment', '4.9'],
    ['Kept to the agreed job', '5.0'],
    ['Communication', '4.8'],
  ]
  return (
    <div className="mx-auto w-full max-w-[320px]" aria-label="Example of a client's record and an approved extra in the WorkedWith app" role="img">
      <div className="rounded-[2.4rem] border-[10px] border-[#1c2c4d] bg-[#F7F5F0] p-4 shadow-2xl">
        <div className="mx-auto mb-4 h-1.5 w-16 rounded-full bg-[#1c2c4d]/20" />
        <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">Client record</p>
        <div className="mt-2 rounded-2xl bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="font-bold text-brand-navy">Sarah H.</p>
            <span className="rounded-full bg-green-50 px-2 py-0.5 text-[11px] font-semibold text-green-700">Paid on time 6 of 6</span>
          </div>
          <p className="mt-0.5 text-xs text-gray-500">Reviewed by 4 trades</p>
          <dl className="mt-3 space-y-2">
            {ratings.map(([k, r]) => (
              <div key={k} className="flex items-center justify-between text-sm">
                <dt className="text-gray-700">{k}</dt>
                <dd className="flex items-center gap-1 font-semibold text-brand-navy">
                  <span className="text-brand-amber" aria-hidden="true">★</span>{r}
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <p className="mt-4 text-[11px] font-semibold uppercase tracking-wide text-gray-500">Extra</p>
        <div className="mt-2 rounded-2xl bg-white p-4 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-brand-navy">Replace rotten joist</p>
              <p className="text-xs text-gray-500">Bathroom refit</p>
            </div>
            <p className="text-sm font-bold text-brand-navy">£180</p>
          </div>
          <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-green-50 px-2.5 py-1.5 text-xs font-semibold text-green-700">
            <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4"><path d="M4 10.5 8 14.5 16 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
            Approved by client, 09:42
          </p>
        </div>
      </div>
      <p className="mt-3 text-center text-xs text-white/40">Example</p>
    </div>
  )
}
