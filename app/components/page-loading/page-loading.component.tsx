import { useEffect, useState } from 'react'
import { useNavigation } from 'react-router'
import EnigmasDetectiveFlamingo from '~/components/enigmas-detective-flamingo/enigmas-detective-flamingo.component'

/** Só aparece se a navegação demorar mais que isso (evita piscar em páginas rápidas). */
const SHOW_DELAY_MS = 350
const MESSAGE_INTERVAL_MS = 2200

const MESSAGES = [
  'Procurando a saída do labirinto…',
  'Embaralhando as cartas…',
  'Rolando os dados…',
  'O flamingo está organizando as peças…',
  'Seguindo as pistas…',
  'Montando o tabuleiro…',
  'Quase lá! Só mais um corredor…',
]

function SkeletonBlock({ className = '' }: { className?: string }) {
  return (
    <div
      className={`page-loading-shimmer bg-foreground/10 rounded-2xl ${className}`}
    />
  )
}

/**
 * Tela de carregamento com o mascote e blocos animados, para navegações lentas.
 * Fica no layout base; não precisa ser adicionada nas páginas.
 */
export default function PageLoading() {
  const navigation = useNavigation()
  const isNavigating = navigation.state === 'loading' && !navigation.formMethod
  const [visible, setVisible] = useState(false)
  const [messageIndex, setMessageIndex] = useState(0)

  useEffect(() => {
    if (!isNavigating) {
      setVisible(false)
      return
    }
    setMessageIndex(Math.floor(Math.random() * MESSAGES.length))
    const timer = window.setTimeout(() => setVisible(true), SHOW_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [isNavigating])

  useEffect(() => {
    if (!visible) return
    const timer = window.setInterval(
      () => setMessageIndex((index) => (index + 1) % MESSAGES.length),
      MESSAGE_INTERVAL_MS,
    )
    return () => window.clearInterval(timer)
  }, [visible])

  if (!visible) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="page-loading-fade bg-background/90 fixed inset-0 z-40 overflow-hidden backdrop-blur-sm"
    >
      <div className="mx-auto flex h-full max-w-3xl flex-col items-center px-6 pt-24 sm:pt-28">
        <EnigmasDetectiveFlamingo
          variant="plain"
          className="page-loading-bob w-16 sm:w-20"
        />
        <p
          key={messageIndex}
          className="page-loading-message font-brand mt-4 text-center text-2xl tracking-wide sm:text-3xl"
        >
          {MESSAGES[messageIndex]}
        </p>

        <div className="mt-10 w-full space-y-4" aria-hidden="true">
          <SkeletonBlock className="h-8 w-1/2" />
          <div className="grid gap-4 sm:grid-cols-3">
            <SkeletonBlock className="h-32" />
            <SkeletonBlock className="h-32" />
            <SkeletonBlock className="h-32 max-sm:hidden" />
          </div>
          <SkeletonBlock className="h-4 w-5/6" />
          <SkeletonBlock className="h-4 w-2/3" />
        </div>
      </div>
    </div>
  )
}
