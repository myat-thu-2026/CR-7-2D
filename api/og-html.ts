import { absoluteAssetUrl, escapeHtml, fetchSiteSettings, getSiteUrl } from './_settings'

export const config = { runtime: 'edge' }

function injectShareMeta(html: string, appName: string, description: string, imageUrl: string, siteUrl: string): string {
  const safeName = escapeHtml(appName)
  const safeDescription = escapeHtml(description)
  const safeImage = escapeHtml(imageUrl)
  const safeUrl = escapeHtml(siteUrl)

  let next = html
    .replace(/<title>[^<]*<\/title>/, `<title>${safeName}</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${safeDescription}" />`)
    .replace(/<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${safeName}" />`)
    .replace(
      /<meta property="og:description" content="[^"]*"\s*\/?>/,
      `<meta property="og:description" content="${safeDescription}" />`,
    )

  const shareTags = [
    `<meta property="og:url" content="${safeUrl}" />`,
    `<meta property="og:site_name" content="${safeName}" />`,
    `<meta property="og:image" content="${safeImage}" />`,
    `<meta name="twitter:card" content="summary" />`,
    `<meta name="twitter:title" content="${safeName}" />`,
    `<meta name="twitter:description" content="${safeDescription}" />`,
    `<meta name="twitter:image" content="${safeImage}" />`,
  ].join('\n    ')

  next = next.replace('</head>', `    ${shareTags}\n  </head>`)
  return next
}

export default async function handler(request: Request): Promise<Response> {
  const settings = await fetchSiteSettings()
  const siteUrl = getSiteUrl(request)
  const pageUrl = new URL(request.url)
  pageUrl.pathname = pageUrl.pathname || '/'
  pageUrl.search = ''
  pageUrl.hash = ''
  const canonicalUrl = pageUrl.toString()
  const description = settings.appSubtitle || `${settings.appName} winning numbers`
  const imageUrl = absoluteAssetUrl(settings.pwaIcon512Url || settings.logoUrl, siteUrl)

  const indexResponse = await fetch(new URL('/index.html', request.url))
  const html = injectShareMeta(await indexResponse.text(), settings.appName, description, imageUrl, canonicalUrl)

  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300, max-age=0',
    },
  })
}
