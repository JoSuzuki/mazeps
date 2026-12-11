import { createCookie } from 'react-router'

/** Guarda o "voltar para" durante a ida e volta do login com Google. */
export const loginReturnCookie = createCookie('mazeps_login_voltar', {
  path: '/',
  httpOnly: true,
  sameSite: 'lax',
  maxAge: 60 * 10,
  secure: process.env.NODE_ENV === 'production',
})
