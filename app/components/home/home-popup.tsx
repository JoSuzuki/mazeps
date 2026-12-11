import { useEffect, useRef, useState } from 'react'
import { useFetcher } from 'react-router'
import { UI_BUTTON_PRIMARY } from '~/components/ui/ui-styles'

/*
 * POP-UP DA PÁGINA INICIAL — editar à vontade.
 *
 * Para trocar por um aviso novo, mude o `id` (ex.: 'quiz-night-2027'):
 * quem já fechou o anterior verá o novo uma vez.
 * Para desligar na hora, troque `HOME_POPUP` por `null`.
 * Ele também some sozinho a partir de `until` (horário de Brasília).
 * As fotos ficam em public/popups/.
 */
export const HOME_POPUP: {
  id: string
  image: string
  imageAlt: string
  title: string
  text: string
  button: string
  /** A partir deste momento o pop-up não aparece mais. */
  until: string
} | null = {
  id: 'quiz-night-2026',
  image: '/popups/quiz-night-2026.jpg',
  imageAlt: 'Os vencedores do Quiz Night 2026 com as garrafas do Mazeps',
  title: 'Parabéns, campeões do Quiz Night 2026!',
  text: 'Um brinde aos vencedores do Quiz Night 2026! Obrigado a todo mundo que jogou com a gente. Até a próxima!',
  button: 'Valeu!',
  until: '2026-12-20T00:00:00-03:00',
}

/** Visitantes sem login: lembra no navegador qual pop-up já fecharam. */
const GUEST_STORAGE_KEY = 'mazeps-home-popup-seen'

/**
 * Aparece só uma vez para cada perfil.
 * - Com login: fica salvo no perfil (não volta em nenhum aparelho).
 * - Sem login: fica salvo no navegador.
 */
export default function HomePopup({
  isLoggedIn,
  seenPopupId,
}: {
  isLoggedIn: boolean
  /** Para quem está logado: id do último pop-up que fechou. */
  seenPopupId: string | null
}) {
  const fetcher = useFetcher()
  const [open, setOpen] = useState(false)
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  // Decide no navegador, depois de carregar (não pesa a página).
  useEffect(() => {
    if (!HOME_POPUP) return
    if (Date.now() >= new Date(HOME_POPUP.until).getTime()) return
    if (isLoggedIn) {
      setOpen(seenPopupId !== HOME_POPUP.id)
      return
    }
    try {
      setOpen(localStorage.getItem(GUEST_STORAGE_KEY) !== HOME_POPUP.id)
    } catch {
      setOpen(false)
    }
  }, [isLoggedIn, seenPopupId])

  useEffect(() => {
    if (!open) return
    closeButtonRef.current?.focus()
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && close()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  function close() {
    setOpen(false)
    if (!HOME_POPUP) return
    if (isLoggedIn) {
      void fetcher.submit(
        { intent: 'dismiss-popup', popupId: HOME_POPUP.id },
        { method: 'post' },
      )
    } else {
      try {
        localStorage.setItem(GUEST_STORAGE_KEY, HOME_POPUP.id)
      } catch {
        /* sem armazenamento: só fecha */
      }
    }
  }

  if (!open || !HOME_POPUP) return null

  return (
    <div
      className="page-loading-fade bg-background/80 fixed inset-0 z-[60] flex items-center justify-center p-4 backdrop-blur-sm"
      onClick={close}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="home-popup-title"
        onClick={(event) => event.stopPropagation()}
        className="home-slide-in border-accent bg-background relative w-full max-w-md overflow-hidden rounded-3xl border-2 shadow-2xl"
      >
        <button
          ref={closeButtonRef}
          type="button"
          onClick={close}
          aria-label="Fechar"
          className="bg-background/80 hover:bg-background absolute top-3 right-3 z-10 flex h-10 w-10 items-center justify-center rounded-full text-2xl leading-none shadow-md backdrop-blur"
        >
          ×
        </button>

        <img
          src={HOME_POPUP.image}
          alt={HOME_POPUP.imageAlt}
          className="aspect-[4/3] w-full object-cover"
        />

        <div className="p-6 text-center">
          <h2
            id="home-popup-title"
            className="text-2xl font-black tracking-tight"
          >
            {HOME_POPUP.title}
          </h2>
          <p className="text-foreground/75 mt-2 text-sm leading-relaxed">
            {HOME_POPUP.text}
          </p>
          <button
            type="button"
            onClick={close}
            className={`${UI_BUTTON_PRIMARY} mt-5 w-full`}
          >
            {HOME_POPUP.button}
          </button>
        </div>
      </div>
    </div>
  )
}
