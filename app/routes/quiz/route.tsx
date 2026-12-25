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
          Escolha uma edição e teste o que você sabe. São 9 categorias: 2 pontos
          por resposta certa, 1 por resposta incompleta. Máximo de{' '}
          {QUIZ_MAX_SCORE} pontos.
        </p>
      </header>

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
