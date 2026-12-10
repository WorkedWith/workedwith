/**
 * Shown the moment a page is tapped, while its data loads, so the app never looks stuck.
 * withChrome draws a stand in for the top bar and bottom menu, for pages that render their own header.
 */
export function PageSkeleton({ withChrome = false }: { withChrome?: boolean }) {
  const body = (
    <main className="mx-auto max-w-2xl space-y-5 px-4 pb-28 pt-6 sm:px-6" aria-busy="true" aria-label="Loading">
      <div className="h-7 w-44 animate-pulse rounded-lg bg-gray-200" />
      <div className="h-4 w-64 animate-pulse rounded bg-gray-100" />
      {[0, 1, 2].map(i => (
        <div key={i} className="h-28 animate-pulse rounded-2xl border border-gray-100 bg-gray-50" />
      ))}
    </main>
  )
  if (!withChrome) return body
  return (
    <>
      <div className="h-14 border-b border-gray-100 bg-white" />
      {body}
      <div className="fixed inset-x-0 bottom-0 h-16 border-t border-gray-200 bg-white lg:hidden" />
    </>
  )
}
