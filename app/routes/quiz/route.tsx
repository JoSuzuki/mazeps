import { Link } from 'react-router'
import type { Route } from './+types/route'
import {
  UI_BUTTON_GHOST,
  UI_BUTTON_PRIMARY,
  UI_CARD,
  UI_CHIP,
  UI_EYEBROW,
  UI_PAGE_TITLE,
} from '~/components/ui/ui-styles'
import { loginUrl } from '~/lib/login-redirect'
import { QUIZ_EDITIONS, QUIZ_MAX_SCORE } from '~/lib/quiz/quiz-editions'
import { isQuizReady, loadQuiz } from '~/lib/quiz/quiz-store.server'

export function meta() {
  return [{ title: 'Quiz Night | Mazeps' }]
}

export async function loader({ context }: Route.LoaderArgs) {
  const editions = await Promise.all(
    QUIZ_EDITIONS.map(async (item) => {
      let ready = false
      if (item.open) {
        try {
          ready = isQuizReady(await loadQuiz(context.prisma, item.edition))
        } catch (error) {
          console.error('[quiz] falha ao carregar edição', item.edition, error)
        }
      }
      return {
        edition: item.edition,
        title: item.title,
        year: item.year,
        ready,
      }
    }),
  )
  return {
    editions,
    isOwner: Boolean(context.currentUser?.isOwner),
    isLoggedIn: Boolean(context.currentUser),
  }
}

export default function Route({ loaderData }: Route.ComponentProps) {
  const { editions, isOwner, isLoggedIn } = loaderData
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
      <header className="mb-8 text-center">
        <p className={UI_EYEBROW}>Mazeps</p>
        <h1 className={UI_PAGE_TITLE}>Quiz Night</h1>
        <p className="text-foreground/70 mx-auto mt-3 max-w-xl text-sm sm:text-base">
          Jogue as edições do nosso Quiz Night e veja quantos dos{' '}
          {QUIZ_MAX_SCORE} pontos você consegue.
        </p>
      </header>

      <section className={`${UI_CARD} mb-8 p-5 sm:p-6`}>
        <h2 className="text-lg font-black">Como funciona</h2>
        <ul className="text-foreground/80 mt-3 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
          <li>
            🧠 Cada Quiz Night tem as mesmas perguntas da noite em que
            aconteceu.
          </li>
          <li>
            📚 São 9 categorias, uma por página: 8 com 10 perguntas e a última
            com 2.
          </li>
          <li>🖼️ As perguntas podem vir em texto, imagem, vídeo ou áudio.</li>
          <li>
            ➡️ Responda e clique em <strong>Próximo</strong>. Depois de
            confirmar, não dá para voltar na categoria.
          </li>
          <li>
            ✅ <strong>2 pontos</strong> por resposta certa e{' '}
            <strong>1 ponto</strong> por resposta incompleta. Acentos,
            maiúsculas e pequenos erros de digitação não contam contra você.
          </li>
          <li>
            🏁 No final você vê a sua pontuação e a sua posição no ranking (as
            respostas certas não são mostradas).
          </li>
          <li className="sm:col-span-2">
            🔒 <strong>Só é permitido um envio por perfil.</strong> É preciso
            entrar na sua conta para jogar, e depois de finalizar não dá para
            jogar de novo.
          </li>
        </ul>
      </section>

      <ul className="grid gap-4 sm:grid-cols-3">
        {editions.map((item) => (
          <li key={item.edition}>
            <div
              className={`${UI_CARD} flex h-full flex-col items-center gap-3 p-6 text-center ${
                item.ready ? '' : 'opacity-70'
              }`}
            >
              <span className="font-brand text-3xl tracking-wide">
                {item.title.replace('Quiz Night ', '')}
              </span>
              <p className="text-sm font-semibold">{item.title}</p>
              {item.year && (
                <p className="text-foreground/60 -mt-2 text-xs">{item.year}</p>
              )}
              {item.ready ? (
                <Link
                  to={
                    isLoggedIn
                      ? `/quiz/${item.edition}`
                      : loginUrl(`/quiz/${item.edition}`)
                  }
                  className={`${UI_BUTTON_PRIMARY} mt-auto`}
                >
                  {isLoggedIn ? 'Jogar' : 'Entrar para jogar'}
                </Link>
              ) : (
                <span className={`${UI_CHIP} mt-auto`}>🚧 Em construção</span>
              )}
              {item.ready && (
                <Link
                  to={`/quiz/${item.edition}/ranking`}
                  className="text-foreground/70 hover:text-foreground text-xs font-semibold underline-offset-2 hover:underline"
                >
                  🏆 Ranking
                </Link>
              )}
            </div>
          </li>
        ))}
      </ul>

      {isOwner && (
        <p className="mt-8 text-center">
          <Link to="/quiz/admin" className={UI_BUTTON_GHOST}>
            ★ Enviar perguntas e gabarito
          </Link>
        </p>
      )}
    </div>
  )
}
