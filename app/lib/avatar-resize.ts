/** Lado da foto de perfil enviada (quadrada). */
export const AVATAR_SIZE = 512

/**
 * Recorta a imagem em quadrado (pelo centro), reduz para 512 px e devolve
 * um JPEG leve. Roda no navegador, antes de enviar.
 */
export async function resizeAvatar(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, {
    imageOrientation: 'from-image',
  })
  const side = Math.min(bitmap.width, bitmap.height)
  const sx = (bitmap.width - side) / 2
  const sy = (bitmap.height - side) / 2
  const size = Math.min(AVATAR_SIZE, side)
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Não deu para processar a imagem.')
  context.imageSmoothingQuality = 'high'
  context.drawImage(bitmap, sx, sy, side, side, 0, 0, size, size)
  bitmap.close()
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error('Não deu para gerar a foto.')),
      'image/jpeg',
      0.88,
    )
  })
}
