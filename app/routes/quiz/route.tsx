import UnderConstruction from '~/components/under-construction/under-construction.component'

export function meta() {
  return [{ title: 'Quiz | Mazeps' }]
}

export default function Route() {
  return (
    <UnderConstruction
      title="Quiz"
      teaser="Estamos afiando as perguntas e escondendo as respostas. Prepare a memória: o Quiz do Mazeps vem aí!"
    />
  )
}
