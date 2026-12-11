/*
 * Depois de entrar (ou se cadastrar), a pessoa volta para a página de onde
 * veio, em vez de cair sempre na página inicial.
 */

export const RETURN_PARAM = 'voltar'
const AUTH_PATHS = [
  '/login',
  '/sign-up',
  '/forgot-password',
  '/reset-password',
  '/oauth',
  '/logout',
]

/** Só caminhos internos do próprio site (nada de //outro-site.com). */
export function safeReturnPath(value: unknown): string | null {
  if (typeof value !== 'string') return null
  if (
    !value.startsWith('/') ||
    value.startsWith('//') ||
    value.includes('\\')
  ) {
    return null
  }
  if (
    AUTH_PATHS.some(
      (path) =>
        value === path ||
        value.startsWith(`${path}/`) ||
        value.startsWith(`${path}?`),
    )
  ) {
    return null
  }
  return value.slice(0, 500)
}

/** Link para o login que volta para `path` depois. */
export function loginUrl(path?: string | null) {
  const safe = safeReturnPath(path)
  return safe && safe !== '/'
    ? `/login?${RETURN_PARAM}=${encodeURIComponent(safe)}`
    : '/login'
}

/** Para onde voltar: ?voltar=… ou, sem ele, a página anterior do próprio site. */
export function returnPathFromRequest(request: Request): string | null {
  const url = new URL(request.url)
  const fromParam = safeReturnPath(url.searchParams.get(RETURN_PARAM))
  if (fromParam) return fromParam
  const referer = request.headers.get('referer')
  if (!referer) return null
  try {
    const ref = new URL(referer)
    if (ref.host !== url.host) return null
    return safeReturnPath(ref.pathname + ref.search)
  } catch {
    return null
  }
}
