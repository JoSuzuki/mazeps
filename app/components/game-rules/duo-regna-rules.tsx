import { RulesDetails, RulesList } from './rules-reminder'

const CARDS: { value: string; name?: string; effect: string }[] = [
  {
    value: 'X',
    name: 'Escudo',
    effect: 'Ninguém vence a rodada, seja qual for a outra carta.',
  },
  {
    value: '0',
    name: 'Bufão',
    effect: 'Perde para quase tudo, mas vence o Rei e o Bispo.',
  },
  {
    value: '1 2 3 5',
    name: 'Cartas comuns',
    effect: 'A maior vence. Cartas iguais empatam.',
  },
  {
    value: '4',
    name: 'Bispo',
    effect:
      'Inverte a disputa: vence as maiores (5 e Rei) e perde para as menores (Bufão, 1, 2 e 3).',
  },
  {
    value: '6',
    name: 'Rei',
    effect:
      'A carta mais forte (você tem duas), mas perde para o Bufão e o Bispo.',
  },
]

/** Lembrete das regras e das cartas do Duo Regna. */
export default function DuoRegnaRules() {
  return (
    <RulesDetails title="Lembrete de regras e cartas">
      <RulesList
        items={[
          <>
            <strong>Objetivo:</strong> juntar{' '}
            <strong>4 cabeças de dragão</strong>. Se os dragões acabarem antes,
            vence quem tiver mais.
          </>,
          <>
            <strong>Cada rodada:</strong> os dois escolhem uma carta em segredo
            e elas são reveladas juntas.
          </>,
          <>
            Quem vence a rodada <strong>puxa o dragão</strong> uma casa para o
            seu lado. Se ele já estava do seu lado, você o{' '}
            <strong>captura</strong> e um novo dragão aparece no centro.
          </>,
          <>
            Os dragões valem <strong>1 ou 2 cabeças</strong>. Empate: nada
            acontece.
          </>,
          <>
            Cartas jogadas vão para o descarte. Quando as duas mãos acabam, todo
            mundo recebe as cartas de volta.
          </>,
        ]}
      />

      <p className="text-foreground/60 mt-5 mb-2 text-xs font-semibold tracking-[0.2em] uppercase">
        As cartas
      </p>
      <ul className="space-y-2">
        {CARDS.map((card) => (
          <li key={card.value} className="flex items-start gap-3">
            <span className="border-foreground/20 bg-surface flex h-9 min-w-9 shrink-0 items-center justify-center rounded-lg border px-2 text-base font-bold whitespace-nowrap">
              {card.value}
            </span>
            <span className="leading-snug">
              {card.name && <strong className="block">{card.name}</strong>}
              <span className="text-foreground/75">{card.effect}</span>
            </span>
          </li>
        ))}
      </ul>
    </RulesDetails>
  )
}
