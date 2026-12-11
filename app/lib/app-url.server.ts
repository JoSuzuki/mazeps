/** Endereço público do site (para links em e-mails). */
export function getAppUrl(request: Request): string {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, '')
  const host =
    request.headers.get('x-forwarded-host') ?? request.headers.get('host')
  const proto =
    request.headers.get('x-forwarded-proto') ??
    (host?.includes('localhost') ? 'http' : 'https')
  return `${proto}://${host}`
}
