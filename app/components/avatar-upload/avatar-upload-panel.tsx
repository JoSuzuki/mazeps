import { useEffect, useRef, useState } from 'react'
import { useFetcher } from 'react-router'
import {
  UI_BUTTON_GHOST,
  UI_BUTTON_PRIMARY,
  UI_FILE_INPUT,
} from '~/components/ui/ui-styles'
import { resizeAvatar } from '~/lib/avatar-resize'

type Result = { ok?: true; avatarUrl?: string | null; error?: string }

/**
 * Admin+: envia a foto de perfil de alguém. A imagem é recortada em
 * quadrado e reduzida no navegador antes de subir.
 */
export default function AvatarUploadPanel({
  userId,
  name,
  displayUrl,
  hasCustomPhoto,
}: {
  userId: number
  name: string
  displayUrl: string
  hasCustomPhoto: boolean
}) {
  const fetcher = useFetcher<Result>({ key: `avatar-${userId}` })
  const inputRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [blob, setBlob] = useState<Blob | null>(null)
  const [error, setError] = useState<string | null>(null)
  const busy = fetcher.state !== 'idle'

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview)
    }
  }, [preview])

  useEffect(() => {
    if (fetcher.state !== 'idle' || !fetcher.data) return
    if (fetcher.data.error) {
      setError(fetcher.data.error)
      return
    }
    setBlob(null)
    setPreview(null)
    if (inputRef.current) inputRef.current.value = ''
  }, [fetcher.state, fetcher.data])

  const choose = async (file: File | undefined) => {
    setError(null)
    setBlob(null)
    setPreview(null)
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Escolha um arquivo de imagem.')
      return
    }
    try {
      const resized = await resizeAvatar(file)
      setBlob(resized)
      setPreview(URL.createObjectURL(resized))
    } catch {
      setError('Não deu para abrir esta imagem. Tente JPG ou PNG.')
    }
  }

  const upload = () => {
    if (!blob) return
    const formData = new FormData()
    formData.set('intent', 'upload')
    formData.set('photo', new File([blob], 'foto.jpg', { type: 'image/jpeg' }))
    void fetcher.submit(formData, {
      method: 'post',
      action: `/users/${userId}/foto`,
      encType: 'multipart/form-data',
    })
  }

  const remove = () => {
    void fetcher.submit(
      { intent: 'remove' },
      { method: 'post', action: `/users/${userId}/foto` },
    )
  }

  const shown = preview ?? displayUrl

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <img
          src={shown}
          alt={`Foto de ${name}`}
          className="border-foreground/20 h-20 w-20 shrink-0 rounded-full border-2 object-cover"
          referrerPolicy="no-referrer"
        />
        <p className="text-foreground/70 text-sm">
          {preview
            ? 'Assim vai ficar. Clique em "Salvar foto" para enviar.'
            : hasCustomPhoto
              ? 'Foto atual.'
              : 'Sem foto enviada (usa o Gravatar ou a letra inicial).'}
        </p>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={(event) => void choose(event.target.files?.[0])}
        className={UI_FILE_INPUT}
        disabled={busy}
      />
      <p className="text-foreground/50 text-xs">
        A foto é recortada em quadrado (pelo centro) e reduzida antes de enviar.
      </p>
      {error && <p className="text-error text-sm">{error}</p>}
      {fetcher.state === 'idle' && fetcher.data?.ok && (
        <p className="text-sm font-semibold">
          ✓ {fetcher.data.avatarUrl ? 'Foto salva.' : 'Foto removida.'}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={upload}
          disabled={!blob || busy}
          className={UI_BUTTON_PRIMARY}
        >
          {busy ? 'Enviando…' : 'Salvar foto'}
        </button>
        {hasCustomPhoto && !preview && (
          <button
            type="button"
            onClick={remove}
            disabled={busy}
            className={UI_BUTTON_GHOST}
          >
            Remover foto
          </button>
        )}
      </div>
    </div>
  )
}
