import type { ReactNode } from 'react'

import type { EnigmaCardSymbol } from '~/generated/prisma/enums'

import {
  ENIGMA_CARD_SYMBOL_OPTIONS,
  EnigmaCardSymbolIcon,
} from './enigma-card-symbol.component'

export function EnigmaCardSymbolFormField({
  defaultSymbol,
  helperText,
}: {
  defaultSymbol: EnigmaCardSymbol
  helperText?: ReactNode
}) {
  return (
    <fieldset
      id="enigma-card-symbol-fieldset"
      className="border-foreground/20 bg-foreground/[0.02] rounded-xl border-2 p-4 shadow-sm"
    >
      <legend className="font-brand text-foreground/70 px-1 text-sm font-semibold tracking-[0.12em] uppercase sm:text-base">
        Símbolo do cartão
      </legend>
      {helperText ? (
        <p className="text-foreground/55 mt-2 mb-4 text-sm">{helperText}</p>
      ) : null}
      <div
        className={`grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5${helperText ? '' : 'mt-2'}`}
      >
        {ENIGMA_CARD_SYMBOL_OPTIONS.map((opt) => (
          <label
            key={opt.value}
            className="border-foreground/20 bg-background hover:border-foreground/30 has-[:checked]:border-primary has-[:checked]:bg-primary/5 has-[:focus-within]:ring-primary/40 flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 px-2 py-3 text-center transition-colors has-[:focus-within]:ring-2"
          >
            <input
              type="radio"
              name="cardSymbol"
              value={opt.value}
              defaultChecked={opt.value === defaultSymbol}
              className="sr-only"
            />
            <EnigmaCardSymbolIcon symbol={opt.value} size="sm" />
            <span className="text-foreground/80 text-[11px] leading-tight font-medium sm:text-xs">
              {opt.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
