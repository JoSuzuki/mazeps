import crypto from 'node:crypto'
import { mkdir, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

/** Arquivos do Quiz Night: imagens, vídeos curtos e áudios. */
const EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/ogg': 'ogg',
  'audio/wav': 'wav',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
}

export const QUIZ_MEDIA_MAX_BYTES = 60 * 1024 * 1024

export const QUIZ_MEDIA_ACCEPT = Object.keys(EXT_BY_MIME).join(',')

/** Grava em /uploads/quiz/<edição>/ com nome aleatório. */
export async function saveQuizMediaFile(file: File, edition: string) {
  const mime = (file.type || '').toLowerCase().split(';')[0].trim()
  const ext = EXT_BY_MIME[mime]
  if (!ext) {
    throw new Error(
      `${file.name}: tipo de arquivo não aceito (${mime || '?'}).`,
    )
  }
  if (file.size > QUIZ_MEDIA_MAX_BYTES) {
    throw new Error(`${file.name}: maior que 60 MB.`)
  }
  const folder = edition.replace(/[^a-z0-9-]/gi, '')
  const dir = join(process.cwd(), 'uploads', 'quiz', folder)
  await mkdir(dir, { recursive: true })
  const filename = `${crypto.randomUUID()}.${ext}`
  await writeFile(join(dir, filename), Buffer.from(await file.arrayBuffer()))
  return `/uploads/quiz/${folder}/${filename}`
}

/** Apaga um arquivo enviado (só dentro de /uploads/quiz/). */
export async function deleteQuizMediaFile(url: string) {
  const match =
    /^\/uploads\/quiz\/([a-z0-9-]+)\/([a-f0-9-]+\.[a-z0-9]+)$/i.exec(url)
  if (!match) return
  await unlink(
    join(process.cwd(), 'uploads', 'quiz', match[1], match[2]),
  ).catch(() => {})
}
