/*
 * Quem está jogando enigmas agora (para o "Acontecendo agora" da home).
 * Fica só na memória do servidor: some sozinho depois de um tempo parado e
 * zera quando o site reinicia, o que não faz falta para algo "ao vivo".
 */

/** Sem abrir fase nem responder por esse tempo, a pessoa sai da lista. */
const ACTIVE_FOR_MS = 15 * 60_000

type Activity = {
  nickname: string
  isSupporter: boolean
  enigmaSlug: string
  enigmaName: string
  phaseOrder: number
  at: number
}

const activityByUser = new Map<number, Activity>()

type Player = {
  id: number
  nickname: string
  isSupporter: boolean
}

/** Registra que a pessoa abriu (ou chegou a) esta fase. */
export function recordEnigmaActivity(
  user: Player | null | undefined,
  enigma: { slug: string; name: string; published: boolean },
  phaseOrder: number,
) {
  if (!user || !enigma.published) return
  activityByUser.set(user.id, {
    nickname: user.nickname,
    isSupporter: Boolean(user.isSupporter),
    enigmaSlug: enigma.slug,
    enigmaName: enigma.name,
    phaseOrder,
    at: Date.now(),
  })
}

/** Terminou o enigma (parabéns / mais por vir): sai da lista. */
export function clearEnigmaActivity(
  user: { id: number } | null | undefined,
  enigmaSlug: string,
) {
  if (!user) return
  if (activityByUser.get(user.id)?.enigmaSlug === enigmaSlug) {
    activityByUser.delete(user.id)
  }
}

export type HomeEnigmaPlayer = {
  nickname: string
  isSupporter: boolean
  phaseOrder: number
}

export type HomeEnigmaActivity = {
  slug: string
  name: string
  players: HomeEnigmaPlayer[]
}

/** Enigmas com gente jogando agora (quem mexeu por último primeiro). */
export function listEnigmaActivity(): HomeEnigmaActivity[] {
  const now = Date.now()
  const recent: Activity[] = []
  for (const [userId, item] of activityByUser) {
    if (now - item.at > ACTIVE_FOR_MS) activityByUser.delete(userId)
    else recent.push(item)
  }
  recent.sort((a, b) => b.at - a.at)

  const bySlug = new Map<string, HomeEnigmaActivity>()
  for (const item of recent) {
    const group = bySlug.get(item.enigmaSlug) ?? {
      slug: item.enigmaSlug,
      name: item.enigmaName,
      players: [],
    }
    group.players.push({
      nickname: item.nickname,
      isSupporter: item.isSupporter,
      phaseOrder: item.phaseOrder,
    })
    bySlug.set(item.enigmaSlug, group)
  }
  // Map mantém a ordem de inserção: enigma com atividade mais recente primeiro.
  return [...bySlug.values()]
}
