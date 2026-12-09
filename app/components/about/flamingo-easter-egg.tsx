import { useRef, useState } from 'react'
import EnigmasDetectiveFlamingo from '~/components/enigmas-detective-flamingo/enigmas-detective-flamingo.component'
import { UI_BUTTON_PRIMARY, UI_CARD, UI_INPUT } from '~/components/ui/ui-styles'

const CLICKS_TO_UNLOCK = 5

/*
 * CHARADA (rascunho — editar à vontade).
 * ACCEPTED_ANSWERS: respostas aceitas, sem acento e em minúsculas.
 */
const RIDDLE =
  'Tenho casas, mas ninguém mora em mim. Tenho peões, mas ninguém trabalha. Todo mundo que me abre quer chegar ao fim. O que sou?'
const ACCEPTED_ANSWERS = ['tabuleiro', 'um tabuleiro', 'o tabuleiro']
const HINT = 'Você está olhando para um agora mesmo, nesta página.'

function normalize(value: string) {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase()
}

async function fireConfetti() {
  try {
    const confetti = (await import('canvas-confetti')).default
    confetti({ particleCount: 140, spread: 80, origin: { y: 0.35 } })
  } catch {
    /* confete é só enfeite */
  }
}

/** Flamingo do topo do Sobre: 5 cliques liberam confete e uma charada secreta. */
export default function FlamingoEasterEgg() {
  const [clicks, setClicks] = useState(0)
  const [unlocked, setUnlocked] = useState(false)
  const [answer, setAnswer] = useState('')
  const [result, setResult] = useState<'idle' | 'right' | 'wrong'>('idle')
  const [showHint, setShowHint] = useState(false)
  const flamingoRef = useRef<HTMLButtonElement>(null)

  const handleClick = () => {
    const next = clicks + 1
    setClicks(next)
    flamingoRef.current?.animate(
      [
        { transform: 'rotate(0)' },
        { transform: 'rotate(-12deg)' },
        { transform: 'rotate(10deg)' },
        { transform: 'rotate(0)' },
      ],
      { duration: 350 },
    )
    if (next >= CLICKS_TO_UNLOCK && !unlocked) {
      setUnlocked(true)
      void fireConfetti()
    }
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    const ok = ACCEPTED_ANSWERS.includes(normalize(answer))
    setResult(ok ? 'right' : 'wrong')
    if (ok) void fireConfetti()
  }

  return (
    <div className="flex flex-col items-center">
      <button
        ref={flamingoRef}
        type="button"
        onClick={handleClick}
        aria-label="Flamingo do Mazeps"
        className="w-20 cursor-pointer sm:w-24"
      >
        <EnigmasDetectiveFlamingo variant="plain" className="w-full" />
      </button>
      {!unlocked && clicks > 0 && clicks < CLICKS_TO_UNLOCK && (
        <p className="text-foreground/50 mt-2 text-xs" aria-live="polite">
          {CLICKS_TO_UNLOCK - clicks === 1 ? 'Mais uma…' : 'Hmm… continue.'}
        </p>
      )}

      {unlocked && (
        <div
          className={`${UI_CARD} home-slide-in mt-6 w-full max-w-md p-5 text-left`}
          role="dialog"
          aria-label="Charada secreta"
        >
          <p className="text-foreground/60 text-[0.7rem] font-semibold tracking-[0.2em] uppercase">
            Você achou um segredo!
          </p>
          <p className="font-brand mt-1 text-2xl tracking-wide">
            Charada do flamingo
          </p>
          <p className="text-foreground/80 mt-2 leading-relaxed">{RIDDLE}</p>
          {result === 'right' ? (
            <p className="bg-success text-on-success mt-4 rounded-2xl px-4 py-3 text-sm font-semibold">
              Acertou! Você tem olhos de investigador. Que tal tentar os
              Enigmas?
            </p>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="mt-4 flex flex-col gap-2 sm:flex-row"
            >
              <label htmlFor="riddle-answer" className="sr-only">
                Sua resposta
              </label>
              <input
                id="riddle-answer"
                value={answer}
                onChange={(event) => {
                  setAnswer(event.target.value)
                  setResult('idle')
                }}
                placeholder="Sua resposta"
                autoComplete="off"
                className={UI_INPUT}
              />
              <button type="submit" className={`${UI_BUTTON_PRIMARY} shrink-0`}>
                Responder
              </button>
            </form>
          )}
          {result === 'wrong' && (
            <p className="text-error mt-2 text-sm font-medium">
              Quase! Tente de novo.
            </p>
          )}
          {result !== 'right' && (
            <button
              type="button"
              onClick={() => setShowHint(true)}
              className="text-foreground/60 hover:text-foreground mt-3 text-xs underline underline-offset-4"
            >
              {showHint ? HINT : 'Quero uma dica'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
