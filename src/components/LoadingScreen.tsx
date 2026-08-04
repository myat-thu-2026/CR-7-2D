import { useSettings } from '../context/SettingsContext'
import { useLanguage } from '../context/LanguageContext'

interface LoadingScreenProps {
  visible: boolean
}

export default function LoadingScreen({ visible }: LoadingScreenProps) {
  const settings = useSettings()
  const { t } = useLanguage()

  if (!visible) return null

  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-surface">
      <div className="flex flex-col items-center gap-5">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-brand-gold border-t-transparent" />
        <p className="text-lg font-semibold tracking-wide text-white">{settings.appName || 'Buffalo 2D'}</p>
        <p className="text-sm text-slate-400">{t('loading')}</p>
      </div>
    </div>
  )
}
