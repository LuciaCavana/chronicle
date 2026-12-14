import { useLanguage } from '../../i18n/useLanguage'

import type { ReactNode } from 'react'
import '../../styles/auth/auth.css'

type AuthLayoutProps = {
  children: ReactNode
}

export default function AuthLayout({
  children,
}: AuthLayoutProps) {
  const { t } = useLanguage()
  return (
    <main className="registro">
      <section className="registro-panel">
        <h1>CHRONICLE</h1>
        <p>{t('auth.tagline')}</p>

        {children}
      </section>
    </main>
  )
}
