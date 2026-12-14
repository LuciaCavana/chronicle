import AppLayout from '../components/layout/AppLayout'
import { useLanguage } from '../i18n/useLanguage'

export default function Home() {
  const { t } = useLanguage()
  return (
    <AppLayout title={t('home.title')} subtitle={t('home.subtitle')}>
      <h2>{t('home.welcome')}</h2>
      <p>{t('home.description')}</p>
    </AppLayout>
  )
}
