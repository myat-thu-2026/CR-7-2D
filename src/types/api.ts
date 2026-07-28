export interface SiteSettings {
  appName: string
  appSubtitle: string
  primaryColor: string
  backgroundColor: string
  cardColor: string
  accentColor: string
  announcement: string
  logoUrl: string
  loadingBannerUrl: string
  backgroundImageUrl: string
  backgroundOverlay: number
  contactPhone: string
  contactEmail: string
  contactTelegram: string
  contactFacebook: string
  contactViber: string
}

export type UploadKind = 'logo' | 'loading' | 'background'
