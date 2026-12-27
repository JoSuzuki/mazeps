import crypto from 'node:crypto'
import { mkdir, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

/*
 * Fotos de perfil enviadas pelo Admin+ (ficam em /uploads/avatars/).
 * O navegador já manda a foto recortada em quadrado e reduzida.
 */

const EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

export const AVATAR_MAX_BYTES = 3 * 1024 * 1024

const UPLOADED = /^\/uploads\/avatars\/([a-f0-9-]+\.(?:jpg|png|webp))$/i

/** Foto que foi enviada para o site (e não um link de fora). */
export function isUploadedAvatar(url: string | null | undefined) {
  return Boolean(url && UPLOADED.test(url))
}

export async function saveAvatarFile(file: File) {
  const mime = (file.type || '').toLowerCase()
  const ext = EXT_BY_MIME[mime]
  if (!ext) throw new Error('Use uma imagem JPG, PNG ou WEBP.')
  if (file.size > AVATAR_MAX_BYTES) throw new Error('A foto passou de 3 MB.')
  const dir = join(process.cwd(), 'uploads', 'avatars')
  await mkdir(dir, { recursive: true })
  const filename = `${crypto.randomUUID()}.${ext}`
  await writeFile(join(dir, filename), Buffer.from(await file.arrayBuffer()))
  return `/uploads/avatars/${filename}`
}

/** Apaga o arquivo de uma foto enviada (links de fora são ignorados). */
export async function deleteAvatarFile(url: string | null | undefined) {
  const match = url ? UPLOADED.exec(url) : null
  if (!match) return
  await unlink(join(process.cwd(), 'uploads', 'avatars', match[1])).catch(
    () => {},
  )
}
