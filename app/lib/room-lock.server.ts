/**
 * Fila por sala: jogadas da mesma sala são processadas uma de cada vez.
 *
 * Sem isso, duas jogadas quase simultâneas (ex.: os dois jogadores do Duo Regna
 * escolhendo carta ao mesmo tempo) leem o mesmo estado e a última gravação apaga
 * a outra — a jogada "some". Salas diferentes continuam rodando em paralelo.
 *
 * Vale para um único servidor (o site roda em 1 máquina no Fly). Se um dia
 * houver várias máquinas, trocar por um lock no banco (SELECT ... FOR UPDATE).
 */
const queues = new Map<string, Promise<unknown>>()

export function withRoomLock<T>(
  key: string,
  task: () => Promise<T>,
): Promise<T> {
  const previous = queues.get(key) ?? Promise.resolve()
  const run = previous.catch(() => undefined).then(task)
  const tail = run.catch(() => undefined)
  queues.set(key, tail)
  void tail.then(() => {
    if (queues.get(key) === tail) queues.delete(key)
  })
  return run
}
