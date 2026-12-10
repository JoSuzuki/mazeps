import { RulesList, RulesPopover } from './rules-reminder'

/** Lembrete rápido das regras do Santorini, no canto da partida. */
export default function SantoriniRules({ className }: { className?: string }) {
  return (
    <RulesPopover title="Regras do Santorini" className={className}>
      <RulesList
        items={[
          <>
            <strong>Objetivo:</strong> subir um construtor até o{' '}
            <strong>3º andar</strong>. Quem chegar primeiro vence.
          </>,
          <>
            <strong>Começo:</strong> cada jogador posiciona seus{' '}
            <strong>2 construtores</strong> em casas livres.
          </>,
          <>
            <strong>Na sua vez:</strong> escolha um construtor,{' '}
            <strong>mova</strong> e depois <strong>construa</strong>.
          </>,
          <>
            <strong>Mover:</strong> 1 casa em qualquer direção, inclusive na
            diagonal. Dá para subir só <strong>1 andar</strong> por vez; descer,
            quantos quiser.
          </>,
          <>
            <strong>Construir:</strong> numa casa vizinha ao construtor que se
            moveu. Cada construção sobe 1 andar; em cima do 3º vai uma{' '}
            <strong>cúpula</strong>, e ninguém entra mais ali.
          </>,
          <>Não dá para mover nem construir onde já tem construtor.</>,
          <>
            Quem não conseguir mover nenhum construtor na sua vez{' '}
            <strong>perde</strong>.
          </>,
          <>
            Antes de confirmar, dá para <strong>desfazer</strong> as ações do
            turno.
          </>,
        ]}
      />
    </RulesPopover>
  )
}
