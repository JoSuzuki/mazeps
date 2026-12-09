import { HeartIcon } from './home-icons'

/**
 * ESBOÇO — faixa com rolagem automática dos nomes de quem apoia o Mazeps.
 * Por enquanto usa os usuários marcados como "Apoiador" (isSupporter).
 * TODO: definir com a equipe a fonte final dos nomes (ex.: lista do Apoia.se) e o visual.
 */
export default function SupportersMarquee({ names }: { names: string[] }) {
  if (names.length === 0) {
    return (
      <div className="text-on-background/60 flex items-center justify-center gap-2 py-3 text-sm">
        <HeartIcon className="h-4 w-4" />
        Seu nome pode aparecer aqui. Apoie o Mazeps!
      </div>
    )
  }

  // Duplica a lista para a rolagem emendar sem "pulo".
  const loop = [...names, ...names]
  // Velocidade constante independente do tamanho da lista.
  const duration = Math.max(20, names.length * 3)

  return (
    <div
      className="home-marquee relative overflow-hidden py-3"
      aria-label="Apoiadores do Mazeps"
    >
      <ul
        className="home-marquee-track flex w-max items-center"
        style={{ '--marquee-duration': `${duration}s` } as React.CSSProperties}
      >
        {loop.map((name, i) => (
          <li
            key={`${name}-${i}`}
            aria-hidden={i >= names.length}
            className="text-on-background/80 flex items-center gap-2 pr-8 text-sm font-medium whitespace-nowrap"
          >
            <HeartIcon className="text-primary h-3.5 w-3.5" />@{name}
          </li>
        ))}
      </ul>
    </div>
  )
}
