export interface SiteSettings {
  appName: string
  appSubtitle: string
  primaryColor: string
  backgroundColor: string
  cardColor: string
  accentColor: string
  announcement: string
  logoUrl: string
  pwaIcon192Url: string
  pwaIcon512Url: string
  loadingBannerUrl: string
  backgroundImageUrl: string
  backgroundOverlay: number
  cardEmblemUrl: string
  contactPhone: string
  contactEmail: string
  contactTelegram: string
  contactFacebook: string
  contactViber: string
}

export type UploadKind = 'logo' | 'loading' | 'background' | 'emblem'
