import { absoluteAssetUrl, fetchSiteSettings, getSiteUrl } from './_settings'

export const config = { runtime: 'edge' }

export default async function handler(request: Request): Promise<Response> {
  const settings = await fetchSiteSettings()
  const siteUrl = getSiteUrl(request)

  const manifest = {
    name: settings.appName,
    short_name: settings.appName.slice(0, 30),
    description: settings.appSubtitle,
    id: '/',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: settings.backgroundColor,
    theme_color: settings.backgroundColor,
    icons: [
      {
        src: absoluteAssetUrl(settings.pwaIcon192Url || '/app-icon-192.png?v=2', siteUrl),
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: absoluteAssetUrl(settings.pwaIcon512Url || '/app-icon-512.png?v=2', siteUrl),
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  }

  return new Response(JSON.stringify(manifest), {
    headers: {
      'Content-Type': 'application/manifest+json; charset=utf-8',
      'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
    },
  })
}
