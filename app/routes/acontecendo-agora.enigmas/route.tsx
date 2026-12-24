import { listEnigmaActivity } from '~/lib/enigma-activity.server'

/**
 * Rota só de dados: GET /acontecendo-agora/enigmas
 * Quem está jogando enigmas agora. A home busca de tempos em tempos para
 * atualizar o "Acontecendo agora" sem recarregar a página (não usa o banco).
 */
export function loader() {
  return { enigmaActivity: listEnigmaActivity() }
}
