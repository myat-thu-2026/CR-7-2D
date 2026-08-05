const BOT_PATTERN =
  /bot|crawl|spider|telegram|facebook|twitter|linkedin|whatsapp|slack|discord|preview|embed/i

export const config = {
  matcher: ['/((?!api/|assets/|.*\\.[\\w]+$).*)'],
}

export default async function middleware(request: Request): Promise<Response | undefined> {
  const userAgent = request.headers.get('user-agent') ?? ''
  if (!BOT_PATTERN.test(userAgent)) return

  const url = new URL('/api/og-html', request.url)
  return fetch(url.toString(), { headers: request.headers })
}
