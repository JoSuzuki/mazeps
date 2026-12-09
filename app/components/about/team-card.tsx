import { useState } from 'react'

export type RpgAttributes = {
  forca: number
  destreza: number
  constituicao: number
  inteligencia: number
  sabedoria: number
  carisma: number
}

export type TeamMember = {
  name: string
  /** Apelido exibido embaixo do cargo. */
  nickname: string
  role: string
  photo: string
  photoPosition?: string
  photoScale?: string
  /** Classe de RPG exibida na carta (ex.: "Mago das Regras"). */
  rpgClass: string
  /** Atributos de 1 a 20, como num RPG de mesa (não usado na carta coringa). */
  attributes?: RpgAttributes
  /** Carta coringa: verso especial, sem atributos. */
  joker?: boolean
}

const ATTRIBUTE_LABELS: Array<{
  key: keyof RpgAttributes
  short: string
  label: string
}> = [
  { key: 'forca', short: 'FOR', label: 'Força' },
  { key: 'destreza', short: 'DES', label: 'Destreza' },
  { key: 'constituicao', short: 'CON', label: 'Constituição' },
  { key: 'inteligencia', short: 'INT', label: 'Inteligência' },
  { key: 'sabedoria', short: 'SAB', label: 'Sabedoria' },
  { key: 'carisma', short: 'CAR', label: 'Carisma' },
]

/**
 * Carta colecionável da equipe: frente com foto, verso com atributos de RPG.
 * Vira ao passar o mouse (computador) ou ao tocar (celular/teclado).
 */
export default function TeamCard({
  member,
  number,
}: {
  member: TeamMember
  /** Número da carta na coleção (#1, #2...). */
  number: number
}) {
  const [flipped, setFlipped] = useState(false)

  return (
    <button
      type="button"
      onClick={() => setFlipped((value) => !value)}
      aria-pressed={flipped}
      aria-label={`Carta de ${member.name}. ${flipped ? 'Mostrando atributos' : 'Toque para ver os atributos'}`}
      className="team-card group aspect-[5/7] w-60 text-left [perspective:1200px]"
    >
      <div
        className={`team-card-inner relative h-full w-full transition-transform duration-700 [transform-style:preserve-3d] ${
          flipped
            ? '[transform:rotateY(180deg)]'
            : 'group-hover:[transform:rotateY(180deg)]'
        }`}
      >
        {/* Frente */}
        <div className="border-primary bg-surface absolute inset-0 flex flex-col overflow-hidden rounded-3xl border-4 shadow-xl [backface-visibility:hidden]">
          <div className="bg-primary text-on-primary flex items-center justify-between px-3 py-1.5">
            <span className="truncate text-[0.95rem] font-extrabold tracking-tight">
              {member.name}
            </span>
            <span className="shrink-0 text-[0.95rem] font-extrabold tracking-tight">
              #{number}
            </span>
          </div>
          <div className="relative m-2 flex-1 overflow-hidden rounded-2xl">
            <img
              src={member.photo}
              alt={member.name}
              loading="lazy"
              className={`h-full w-full object-cover ${member.photoPosition ?? ''} ${member.photoScale ?? ''}`}
            />
            <span className="bg-accent text-on-accent absolute bottom-2 left-2 rounded-full px-2.5 py-0.5 text-[0.65rem] font-bold shadow">
              {member.rpgClass}
            </span>
          </div>
          <div className="relative px-2 pt-0.5 pb-2.5 text-center">
            <p className="text-foreground/85 truncate text-[0.74rem] leading-snug font-semibold whitespace-nowrap">
              {member.role}
            </p>
            <p className="mt-0.5 px-7 text-base leading-tight font-extrabold tracking-tight">
              {member.nickname}
            </p>
            <span
              aria-hidden="true"
              className="text-foreground/60 group-hover:text-primary absolute right-2.5 bottom-1.5 text-2xl leading-none transition-colors"
            >
              ↻
            </span>
          </div>
        </div>

        {/* Verso */}
        {member.joker || !member.attributes ? (
          <div className="team-card-joker border-primary absolute inset-0 flex [transform:rotateY(180deg)] items-center justify-center overflow-hidden rounded-3xl border-4 shadow-xl [backface-visibility:hidden]">
            <span className="text-on-primary/80 absolute top-3 left-4 text-2xl font-extrabold">
              ★
            </span>
            <span className="text-on-primary/80 absolute right-4 bottom-3 rotate-180 text-2xl font-extrabold">
              ★
            </span>
            <span className="team-card-joker-text font-brand -rotate-[35deg] text-7xl tracking-wider">
              SABUJO
            </span>
          </div>
        ) : (
          <div className="border-primary bg-surface absolute inset-0 flex [transform:rotateY(180deg)] flex-col rounded-3xl border-4 p-4 shadow-xl [backface-visibility:hidden]">
            <p className="text-lg font-extrabold tracking-tight">
              {member.name}
            </p>
            <p className="text-foreground/70 text-[0.72rem] font-semibold tracking-wider uppercase">
              {member.rpgClass}
            </p>
            <ul className="mt-3 grid flex-1 grid-cols-2 content-center gap-2">
              {ATTRIBUTE_LABELS.map((attribute) => {
                const value = member.attributes![attribute.key]
                return (
                  <li
                    key={attribute.key}
                    title={attribute.label}
                    className="border-foreground/20 bg-background flex flex-col items-center rounded-xl border py-1.5"
                  >
                    <span className="text-foreground/70 text-[0.65rem] font-bold tracking-widest">
                      {attribute.short}
                    </span>
                    <span className="flex items-baseline gap-1.5">
                      <span className="text-2xl leading-none font-extrabold">
                        {value}
                      </span>
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </div>
    </button>
  )
}
