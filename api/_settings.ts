export interface ShareSettings {
  appName: string
  appSubtitle: string
  logoUrl: string
  pwaIcon512Url: string
  backgroundColor: string
  pwaIcon192Url: string
}

const DEFAULT: ShareSettings = {
  appName: '2D Lottery',
  appSubtitle: 'Myanmar 2D winning numbers',
  logoUrl: '',
  pwaIcon512Url: '',
  backgroundColor: '#050505',
  pwaIcon192Url: '',
}

let cache: { settings: ShareSettings; expires: number } | null = null

export async function fetchSiteSettings(): Promise<ShareSettings> {
  if (cache && cache.expires > Date.now()) return cache.settings

  const url = process.env.VITE_SUPABASE_URL?.trim()
  const key = process.env.VITE_SUPABASE_ANON_KEY?.trim()
  if (!url || !key) return DEFAULT

  try {
    const response = await fetch(`${url}/rest/v1/kv_store?key=eq.settings&select=value`, {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
      },
    })
    if (!response.ok) return DEFAULT

    const rows = (await response.json()) as Array<{ value?: Partial<ShareSettings> }>
    const value = rows[0]?.value
    const settings: ShareSettings = {
      appName: value?.appName?.trim() || DEFAULT.appName,
      appSubtitle: value?.appSubtitle?.trim() || DEFAULT.appSubtitle,
      logoUrl: value?.logoUrl?.trim() || '',
      pwaIcon512Url: value?.pwaIcon512Url?.trim() || '',
      backgroundColor: value?.backgroundColor?.trim() || DEFAULT.backgroundColor,
      pwaIcon192Url: value?.pwaIcon192Url?.trim() || '',
    }

    cache = { settings, expires: Date.now() + 60_000 }
    return settings
  } catch {
    return DEFAULT
  }
}

export function getSiteUrl(request?: Request): string {
  if (request) {
    const { origin } = new URL(request.url)
    if (origin.startsWith('http')) return origin
  }

  const siteUrl = process.env.SITE_URL?.trim()
  if (siteUrl) return siteUrl.replace(/\/$/, '')

  const productionUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim()
  if (productionUrl) return `https://${productionUrl.replace(/^https?:\/\//, '')}`

  return 'https://gold-dragon-2d.vercel.app'
}

export function absoluteAssetUrl(path: string, siteUrl: string): string {
  if (!path) return `${siteUrl}/app-icon-512.png`
  if (path.startsWith('http://') || path.startsWith('https://')) return path
  return `${siteUrl}${path.startsWith('/') ? path : `/${path}`}`
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}
