import { Resend } from 'resend'

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null

const FROM_EMAIL =
  process.env.RESEND_FROM_EMAIL ?? 'Mazeps <onboarding@resend.dev>'

export async function sendPasswordResetEmail(
  to: string,
  resetUrl: string,
): Promise<{ success: boolean; error?: string }> {
  if (!resend) {
    if (process.env.NODE_ENV === 'development') {
      console.log('\n📧 [DEV] Link de redefinição (email não configurado):')
      console.log(`   Para: ${to}`)
      console.log(`   Link: ${resetUrl}\n`)
      return { success: true }
    }
    return {
      success: false,
      error: 'Email não configurado. Configure RESEND_API_KEY no servidor.',
    }
  }

  const { error } = await resend.emails.send({
    from: FROM_EMAIL,
    to,
    subject: 'Redefinir senha - Mazeps',
    html: `
      <p>Olá!</p>
      <p>Você solicitou a redefinição de senha. Clique no link abaixo para criar uma nova senha:</p>
      <p><a href="${resetUrl}" style="color: #6366f1; text-decoration: underline;">Redefinir senha</a></p>
      <p>O link expira em 1 hora. Se você não solicitou isso, ignore este email.</p>
      <p>— Equipe Mazeps</p>
    `,
  })

  if (error) {
    if (process.env.NODE_ENV === 'development') {
      console.error('Resend error:', error)
      console.log('\n📧 [DEV] Link de redefinição (Resend falhou):')
      console.log(`   Para: ${to}`)
      console.log(`   Link: ${resetUrl}\n`)
      return { success: true }
    }
    const errMsg = String(
      (error as { message?: string })?.message ??
        (error as { error?: string })?.error ??
        '',
    )
    const msg = /domain|verified|recipient|sandbox/i.test(errMsg)
      ? 'Domínio de email não verificado. Adicione e verifique seu domínio no Resend (resend.com/domains) para enviar a qualquer destinatário.'
      : 'Falha ao enviar email. Tente novamente.'
    return { success: false, error: msg }
  }

  return { success: true }
}

/*
 * ASSINATURA DE TODOS OS E-MAILS DE AVISO — editar à vontade.
 * A imagem fica em public/email/assinatura-mazeps.gif; os links vão embaixo
 * dela, porque o texto de dentro da imagem não é clicável.
 */
const EMAIL_SIGNATURE_IMAGE_PATH = '/email/assinatura-mazeps.gif'
const EMAIL_SIGNATURE_LINKS = [
  { label: 'Instagram', url: 'https://www.instagram.com/mazeps.br/' },
  { label: 'mazeps.com', url: 'https://mazeps.com' },
  {
    label: 'Mazeps Cast',
    url: 'https://open.spotify.com/show/4F5XP0krLmZIWJWxO2hftL',
  },
]

/**
 * Remetente dos avisos de evento. O "esqueci minha senha" continua saindo de
 * RESEND_FROM_EMAIL (noreply). Qualquer endereço @mazeps.com funciona, porque
 * o domínio está verificado no Resend.
 */
const ANNOUNCEMENTS_FROM_EMAIL =
  process.env.RESEND_ANNOUNCEMENTS_FROM ?? 'Equipe Mazeps <avisos@mazeps.com>'

/** Respostas aos avisos vão para o Gmail do Mazeps. */
const EMAIL_REPLY_TO = process.env.RESEND_REPLY_TO ?? 'mazeps.br@gmail.com'

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** Texto digitado pelo admin → HTML seguro (parágrafos e quebras de linha). */
function messageToHtml(message: string) {
  return message
    .trim()
    .split(/\n{2,}/)
    .map(
      (paragraph) =>
        `<p style="margin:0 0 14px">${escapeHtml(paragraph).replace(/\n/g, '<br>')}</p>`,
    )
    .join('')
}

export type EventAnnouncementRecipient = {
  email: string
  nickname: string
  /** Link "Não quero mais avisos deste evento" desta pessoa. */
  unsubscribeUrl: string
}

type AnnouncementContent = {
  eventName: string
  eventUrl: string
  message: string
  nickname: string
  unsubscribeUrl: string
}

/*
 * Visual de carta (texto simples, link em vez de botão): ajuda o Gmail a
 * entregar na caixa Principal em vez de Promoções. A assinatura em GIF fica.
 */
export function eventAnnouncementHtml({
  eventName,
  eventUrl,
  message,
  nickname,
  unsubscribeUrl,
}: AnnouncementContent) {
  const origin = new URL(eventUrl).origin
  const signatureLinks = EMAIL_SIGNATURE_LINKS.map(
    (link) =>
      `<a href="${link.url}" style="color:#5c6666;text-decoration:underline">${escapeHtml(link.label)}</a>`,
  ).join(' &nbsp;·&nbsp; ')
  return `<!doctype html>
<html lang="pt-BR"><body style="margin:0;padding:16px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#222222">
  <div style="max-width:560px">
    <p style="margin:0 0 14px">Oi, ${escapeHtml(nickname)}!</p>
    ${messageToHtml(message)}
    <p style="margin:0 0 14px">Todos os detalhes de <strong>${escapeHtml(eventName)}</strong> estão na página do evento: <a href="${eventUrl}" style="color:#1a5fb4">${eventUrl.replace(/^https?:\/\//, '')}</a></p>
    <div style="margin:24px 0 0">
      <img src="${origin}${EMAIL_SIGNATURE_IMAGE_PATH}" width="320" alt="Mazeps · Seu labirinto lúdico" style="display:block;width:320px;max-width:100%;height:auto;border:0">
      <p style="margin:6px 0 0;font-size:13px">${signatureLinks}</p>
    </div>
    <p style="margin:28px 0 0;font-size:12px;line-height:1.5;color:#777777">
      Você recebeu este e-mail porque fez pré check-in neste evento no site do Mazeps.
      Usa o Gmail e este e-mail caiu em Promoções? Arraste-o para a caixa Principal para receber os próximos lá.<br>
      <a href="${unsubscribeUrl}" style="color:#777777">Não quero mais avisos deste evento</a>
    </p>
  </div>
</body></html>`
}

function eventAnnouncementText({
  eventName,
  eventUrl,
  message,
  nickname,
  unsubscribeUrl,
}: AnnouncementContent) {
  return [
    `Oi, ${nickname}!`,
    '',
    message.trim(),
    '',
    `Todos os detalhes de ${eventName} estão na página do evento: ${eventUrl}`,
    '',
    'Equipe Mazeps · Seu labirinto lúdico',
    ...EMAIL_SIGNATURE_LINKS.map((link) => `${link.label}: ${link.url}`),
    '',
    '---',
    'Você recebeu este e-mail porque fez pré check-in neste evento no site do Mazeps.',
    `Não quero mais avisos deste evento: ${unsubscribeUrl}`,
  ].join('\n')
}

/**
 * Manda o aviso do admin por e-mail para cada pessoa, em lotes de 100.
 * Cada e-mail é individual (ninguém vê o endereço dos outros) e tem o próprio
 * link de descadastro. Retorna quantos foram aceitos pelo serviço de e-mail.
 */
export async function sendEventAnnouncementEmails({
  eventName,
  eventUrl,
  message,
  recipients,
}: {
  eventName: string
  eventUrl: string
  message: string
  recipients: EventAnnouncementRecipient[]
}): Promise<{ sent: number; error?: string }> {
  if (recipients.length === 0) return { sent: 0 }
  const subject = `Aviso sobre ${eventName}`

  if (!resend) {
    if (process.env.NODE_ENV === 'development') {
      console.log(
        `\n📧 [DEV] Aviso "${subject}" (email não configurado) para ${recipients.length} pessoa(s):`,
      )
      for (const recipient of recipients) {
        console.log(
          `   ${recipient.email} · descadastro: ${recipient.unsubscribeUrl}`,
        )
      }
      return { sent: recipients.length }
    }
    return { sent: 0, error: 'Email não configurado (RESEND_API_KEY).' }
  }

  let sent = 0
  let lastError: string | undefined
  for (let start = 0; start < recipients.length; start += 100) {
    const chunk = recipients.slice(start, start + 100)
    const { error } = await resend.batch.send(
      chunk.map((recipient) => ({
        from: ANNOUNCEMENTS_FROM_EMAIL,
        to: recipient.email,
        replyTo: EMAIL_REPLY_TO,
        subject,
        html: eventAnnouncementHtml({
          eventName,
          eventUrl,
          message,
          nickname: recipient.nickname,
          unsubscribeUrl: recipient.unsubscribeUrl,
        }),
        text: eventAnnouncementText({
          eventName,
          eventUrl,
          message,
          nickname: recipient.nickname,
          unsubscribeUrl: recipient.unsubscribeUrl,
        }),
        headers: {
          'List-Unsubscribe': `<${recipient.unsubscribeUrl}>`,
        },
      })),
    )
    if (error) {
      console.error('[avisos] falha ao enviar lote de e-mails', error)
      lastError = String((error as { message?: string }).message ?? 'erro')
    } else {
      sent += chunk.length
    }
  }
  return { sent, error: lastError }
}
