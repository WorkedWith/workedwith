import { AppHeader } from '@/components/app-header'
import { AccountStandingBanner } from '@/components/account-standing-banner'

export default function GroupLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AppHeader />
      <AccountStandingBanner />
      {children}
    </>
  )
}
