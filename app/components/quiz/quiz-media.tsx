import type { QuizMedia } from '~/lib/quiz/quiz-editions'

/** Imagem, vídeo, vídeo do YouTube ou áudio de uma pergunta/categoria. */
export default function QuizMediaView({ media }: { media: QuizMedia[] }) {
  if (media.length === 0) return null
  return (
    <div className="flex flex-col items-center gap-3">
      {media.map((item, index) => {
        if (item.kind === 'image') {
          return (
            <img
              key={index}
              src={item.url}
              alt={item.alt}
              loading="lazy"
              className="max-h-96 w-auto max-w-full rounded-xl object-contain"
            />
          )
        }
        if (item.kind === 'video') {
          return (
            <video
              key={index}
              src={item.url}
              controls
              preload="metadata"
              className="max-h-96 w-full rounded-xl"
            />
          )
        }
        if (item.kind === 'youtube') {
          return (
            <div
              key={index}
              className="aspect-video w-full overflow-hidden rounded-xl"
            >
              <iframe
                src={item.url}
                title="Vídeo da pergunta"
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            </div>
          )
        }
        return (
          <audio
            key={index}
            src={item.url}
            controls
            preload="metadata"
            className="w-full"
          />
        )
      })}
    </div>
  )
}
