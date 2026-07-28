import type { SiteSettings } from '../types/api'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferredPrompt: BeforeInstallPromptEvent | null = null

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    deferredPrompt = event as BeforeInstallPromptEvent
  })

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null
  })
}

export async function requestPwaInstall(): Promise<'accepted' | 'dismissed' | 'installed' | 'unavailable'> {
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    ('standalone' in navigator && navigator.standalone === true)

  if (isStandalone) return 'installed'
  if (!deferredPrompt) return 'unavailable'

  const prompt = deferredPrompt
  await prompt.prompt()
  const { outcome } = await prompt.userChoice
  if (outcome === 'accepted') deferredPrompt = null
  return outcome
}

export async function createPwaIcons(file: File): Promise<{ icon192: Blob; icon512: Blob }> {
  const image = await loadImage(file)
  try {
    const [icon192, icon512] = await Promise.all([
      renderSquareIcon(image, 192),
      renderSquareIcon(image, 512),
    ])
    return { icon192, icon512 }
  } finally {
    URL.revokeObjectURL(image.src)
  }
}

export async function syncPwaManifest(settings: SiteSettings): Promise<void> {
  if (!('serviceWorker' in navigator)) return

  const manifest = {
    name: settings.appName || 'CR 7 Hourly 2D',
    short_name: (settings.appName || 'CR 7').slice(0, 30),
    description: settings.appSubtitle || 'Myanmar hourly 2D winning numbers',
    id: '/',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: settings.backgroundColor,
    theme_color: settings.backgroundColor,
    icons: [
      {
        src: settings.pwaIcon192Url || '/app-icon-192.png?v=2',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: settings.pwaIcon512Url || '/app-icon-512.png?v=2',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  }

  const registration = await navigator.serviceWorker.ready
  const worker = navigator.serviceWorker.controller || registration.active
  if (!worker) return

  await sendManifestToWorker(worker, manifest)

  const manifestLink = document.querySelector<HTMLLinkElement>('link[rel="manifest"]')
  if (manifestLink) {
    const version = hashString(`${settings.logoUrl}|${settings.pwaIcon512Url}|${settings.appName}`)
    manifestLink.href = `/manifest.webmanifest?v=${version}`
  }

  const iconLink = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
  if (iconLink && settings.pwaIcon192Url) iconLink.href = settings.pwaIcon192Url
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => {
      URL.revokeObjectURL(image.src)
      reject(new Error('Could not process the selected logo'))
    }
    image.src = URL.createObjectURL(file)
  })
}

function renderSquareIcon(image: HTMLImageElement, size: number): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Image processing is not supported by this browser')

  const scale = Math.max(size / image.naturalWidth, size / image.naturalHeight)
  const width = image.naturalWidth * scale
  const height = image.naturalHeight * scale
  context.drawImage(image, (size - width) / 2, (size - height) / 2, width, height)

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => blob ? resolve(blob) : reject(new Error('Could not create the app icon')),
      'image/png',
    )
  })
}

function sendManifestToWorker(worker: ServiceWorker, manifest: object): Promise<void> {
  return new Promise((resolve) => {
    const channel = new MessageChannel()
    const timeout = window.setTimeout(resolve, 2_000)
    channel.port1.onmessage = () => {
      window.clearTimeout(timeout)
      resolve()
    }
    worker.postMessage({ type: 'UPDATE_MANIFEST', manifest }, [channel.port2])
  })
}

function hashString(value: string): string {
  let hash = 0
  for (let index = 0; index < value.length; index += 1) {
    hash = ((hash << 5) - hash + value.charCodeAt(index)) | 0
  }
  return Math.abs(hash).toString(36)
}
