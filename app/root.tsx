import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useRouteLoaderData,
} from 'react-router'
import type { Route } from './+types/root'
import { useNonce } from './services/nonce'
import NotFoundPage from '~/components/not-found-page/not-found-page.component'
import './app.css'

export const links: Route.LinksFunction = () => [
  { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
  {
    rel: 'preconnect',
    href: 'https://fonts.gstatic.com',
    crossOrigin: 'anonymous',
  },
  {
    rel: 'stylesheet',
    href: 'https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&display=swap',
  },
]

/** Endereço público do site, para as prévias de link (WhatsApp, Instagram...). */
export const loader = ({ request }: Route.LoaderArgs) => {
  const origin =
    process.env.APP_URL?.replace(/\/$/, '') || new URL(request.url).origin
  return { origin }
}

const SITE_NAME = 'Mazeps'
const SITE_TITLE = 'Mazeps - Seu Labirinto Lúdico'
const SITE_DESCRIPTION =
  'Eventos, jogos online, enigmas e podcasts da comunidade Mazeps. Venha jogar com a gente!'

/** Prévia de link + ícones de app. Fica no <head> de todas as páginas. */
function SiteHeadTags() {
  const data = useRouteLoaderData<typeof loader>('root')
  const origin = data?.origin ?? ''
  const image = `${origin}/og-image.png`
  return (
    <>
      <meta name="theme-color" content="#1d2c2a" />
      <link rel="icon" href="/favicon.ico" sizes="48x48" />
      <link
        rel="icon"
        type="image/png"
        sizes="192x192"
        href="/icons/icon-192.png"
      />
      <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
      <link rel="manifest" href="/site.webmanifest" />
      <meta name="apple-mobile-web-app-title" content={SITE_NAME} />
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content="pt_BR" />
      <meta property="og:title" content={SITE_TITLE} />
      <meta property="og:description" content={SITE_DESCRIPTION} />
      {origin && <meta property="og:url" content={origin} />}
      <meta property="og:image" content={image} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content="Mazeps - Seu Labirinto Lúdico" />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={SITE_TITLE} />
      <meta name="twitter:description" content={SITE_DESCRIPTION} />
      <meta name="twitter:image" content={image} />
    </>
  )
}

export const meta = ({}: Route.MetaArgs) => {
  return [
    { title: 'Mazeps' },
    { name: 'description', content: SITE_DESCRIPTION },
  ]
}

export function Layout({ children }: { children: React.ReactNode }) {
  const nonce = useNonce()

  return (
    <html
      lang="pt-BR"
      data-theme="flamingo"
      className="font-default bg-background text-on-background h-full"
    >
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <SiteHeadTags />
        <Links />
        <script
          nonce={nonce}
          suppressHydrationWarning
          dangerouslySetInnerHTML={{
            __html: `
            (function(){
      const savedTheme = localStorage.getItem('theme')
      const allowed = ['flamingo', 'pegasus', 'golden']
      if (savedTheme && allowed.includes(savedTheme)) {
        document.documentElement.setAttribute('data-theme', savedTheme)
        document.cookie = 'mazepsTheme=' + encodeURIComponent(savedTheme) + '; path=/; max-age=31536000; samesite=lax'
      }
    })()`,
          }}
        ></script>
      </head>
      <body className="flex h-full flex-col">
        {children}
        <ScrollRestoration nonce={nonce} />
        <Scripts nonce={nonce} />
      </body>
    </html>
  )
}

export default function App() {
  return <Outlet />
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  if (isRouteErrorResponse(error) && error.status === 404) {
    return <NotFoundPage />
  }

  let message = 'Oops!'
  let details = 'An unexpected error occurred.'
  let stack: string | undefined

  if (isRouteErrorResponse(error)) {
    message = `Erro ${error.status}`
    details = error.statusText || details
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message
    stack = error.stack
  }

  return (
    <main className="container mx-auto p-4 pt-16">
      <h1>{message}</h1>
      <p>{details}</p>
      {stack && (
        <pre className="w-full overflow-x-auto p-4">
          <code>{stack}</code>
        </pre>
      )}
    </main>
  )
}
