import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Check your email | WorkedWith',
  robots: { index: false },
}

export default function CheckEmailPage() {
  return (
    <main className="min-h-screen bg-brand-navy flex flex-col items-center px-4 pb-10 pt-8 sm:justify-center sm:py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <a href="/" className="text-2xl font-bold tracking-tight text-white">
            Worked<span className="text-brand-amber">With</span>
          </a>
        </div>

        <div className="rounded-2xl bg-white px-6 py-8 text-center shadow-xl sm:px-8">
          <div className="mb-4 text-4xl" aria-hidden>✉️</div>

          <h1 className="text-2xl font-bold text-brand-navy">
            Check your email
          </h1>

          <p className="mt-4 text-sm leading-relaxed text-gray-600">
            We&apos;ve sent a verification link to your email address. Click the link to verify your account and continue.
          </p>

          <p className="mt-4 text-xs leading-relaxed text-gray-400">
            Didn&apos;t receive it? Check your spam folder. The link expires after 24 hours.
          </p>

          <a
            href="/"
            className="mt-8 inline-flex min-h-[44px] items-center text-sm font-medium text-brand-amber hover:underline"
          >
            ← Back to home
          </a>
        </div>
      </div>
    </main>
  )
}
