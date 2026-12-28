import type { Metadata } from 'next'
import { SiteHeader } from '@/components/site-header'

export const metadata: Metadata = {
  title: 'Privacy Policy | WorkedWith',
  description: 'How WorkedWith collects, uses and protects your personal data.',
}

export default async function PrivacyPage() {
  return (
    <>
    <SiteHeader />
    <main className="bg-gray-50">
      <header className="bg-brand-navy px-4 pb-12 pt-10 sm:px-6">
        <div className="mx-auto max-w-3xl">
          <h1 className="mt-8 text-3xl font-bold text-white sm:text-4xl">Privacy Policy</h1>
          <p className="mt-2 text-sm text-white/50">Last updated: June 2026</p>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="prose prose-gray max-w-none space-y-10">

          <Section n={1} title="What data we collect">
            <p>When you register: your name, email address, and mobile phone number. If you choose to verify your identity: a photo of your driving licence or passport, and a selfie taken on your phone, both of which are used only for a manual face and name check and deleted after admin review. We retain only a one-way hash of the document number. ID verification is optional. When you use the platform: job records, reviews you submit, reviews submitted about you, search lookups you perform, and notification activity. When you subscribe: your Stripe customer ID and subscription status. We do not store card details. Device and connection data: IP address and user agent, used for fraud detection. Searches on Find and taps on Call or Email buttons are recorded, with no name, to measure demand and improve the service.</p>
          </Section>

          <Section n={2} title="Legal basis for processing">
            <p>Contract: to provide the WorkedWith service. Legitimate interest: to detect fraud, prevent fake reviews, and maintain platform integrity. Legal obligation: to comply with applicable law.</p>
          </Section>

          <Section n={3} title="How we use your data">
            <p>To operate your account and provide the platform. To verify your identity. To facilitate job logging and review submission. To send transactional emails. To detect and prevent fake reviews and abuse. To comply with our legal obligations.</p>
          </Section>

          <Section n={4} title="Identity hashes and account closure">
            <p>When an account is closed, we retain a one-way hash of your verified phone number and ID document number if provided. These hashes are retained indefinitely under legitimate interest to prevent banned users from creating new accounts. Raw numbers and licence images are not retained after closure.</p>
          </Section>

          <Section n={5} title="Reviews and reputation data">
            <p>Reviews submitted about you are retained even if your account is closed, as they form part of another user&apos;s history. Your name on those reviews is anonymised on closure.</p>
          </Section>

          <Section n={6} title="Who we share data with">
            <p>Supabase: database and authentication. Resend: transactional email. Twilio: SMS verification. Stripe: subscription billing. AWS Rekognition: automated image moderation for profile photos. Companies House API: business verification. Meta: advertising measurement, only if you accept marketing cookies (see Cookies). If you are a client, signed in tradespeople can look up your WorkedWith profile using your username, email address or mobile number, and each lookup is logged. What they see depends on their plan, and your full name is never shown. We do not sell your data. We only use it to measure our own adverts if you accept marketing cookies.</p>
          </Section>

          <Section n={7} title="Data retention">
            <p>Active account data: retained for the duration of your account. Review data: retained indefinitely, anonymised on account closure. Identity hashes: retained indefinitely for fraud prevention. ID document images and selfies: deleted after admin review. Insurance certificates you upload: seen only by WorkedWith admins, never shown to clients, and deleted when you replace them or 30 days after they run out. Proof you send about a declined job request (invoices, bank transfers, messages): shown only to WorkedWith admins and deleted 30 days after we decide. Search audit logs: retained for 12 months. Find search records: kept for 12 months, then reduced to weekly totals with no personal data. Network and browser hashes used to spot fake reviews: salted one way hashes recorded when you sign up, log or confirm a job and submit a review, used only to detect fake reviews, and deleted after 90 days.</p>
          </Section>

          <Section n={8} title="Your rights">
            <p>Under UK GDPR you have the right to access, correct, or delete your personal data, object to processing, and data portability. Contact <a href="mailto:hello@workedwith.co.uk" className="text-brand-amber hover:underline">hello@workedwith.co.uk</a>. We will respond within 30 days.</p>
          </Section>

          <Section n={9} title="Cookies" id="cookies">
            <p>We use essential cookies to keep you signed in and to remember your cookie choice. These are always on.</p>
            <p>If you choose &quot;Accept all&quot;, we also use the Meta Pixel (from Meta Platforms Ireland Ltd) to measure how our adverts on Facebook and Instagram perform, for example how many people sign up after seeing one. It sets Meta cookies and shares page visits and sign ups with Meta. When you sign up, we may also send Meta a scrambled (hashed) copy of your email address so it can match the sign up to an advert; Meta can&apos;t read the email from it. None of this happens unless you accept, and you can change your mind at any time with &quot;Cookie settings&quot; at the bottom of our pages.</p>
          </Section>

          <Section n={10} title="Security">
            <p>We use encrypted connections, row-level security on all database tables, and access controls. Sensitive identifiers are stored as one-way hashes where possible.</p>
          </Section>

          <Section n={11} title="Contact and complaints">
            <p>Data controller: WorkedWith, <a href="mailto:hello@workedwith.co.uk" className="text-brand-amber hover:underline">hello@workedwith.co.uk</a>. You have the right to complain to the Information Commissioner&apos;s Office at <a href="https://ico.org.uk" target="_blank" rel="noopener noreferrer" className="text-brand-amber hover:underline">ico.org.uk</a>.</p>
          </Section>

        </div>
      </div>
    </main>
    </>
  )
}

function Section({ n, title, id, children }: { n: number; title: string; id?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24">
      <h2 className="text-lg font-bold text-brand-navy mb-3">{n}. {title}</h2>
      <div className="text-gray-700 leading-relaxed space-y-3">{children}</div>
    </section>
  )
}
