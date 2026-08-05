export const config = {
  matcher: ['/'],
}

export default async function middleware(request: Request): Promise<Response | undefined> {
  const url = new URL('/api/og-html', request.url)
  return fetch(url.toString(), { headers: request.headers })
}
