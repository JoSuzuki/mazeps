import { useEffect } from 'react'

/**
 * Animação de entrada leve: só CSS + um IntersectionObserver.
 * Nada é escondido no HTML do servidor; a classe `home-reveal-ready` só é posta
 * depois de carregar, então o primeiro carregamento não fica mais pesado
 * e, sem JavaScript, tudo aparece normalmente.
 */
export function useHomeReveal() {
  useEffect(() => {
    const root = document.documentElement
    const elements = Array.from(
      document.querySelectorAll<HTMLElement>('[data-reveal]'),
    )
    if (elements.length === 0) return

    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches
    if (reduceMotion || !('IntersectionObserver' in window)) return

    // O que já está visível ao abrir a página não anima.
    const viewportHeight = window.innerHeight
    for (const element of elements) {
      if (element.getBoundingClientRect().top < viewportHeight) {
        element.classList.add('is-visible')
      }
    }
    root.classList.add('home-reveal-ready')

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible')
            observer.unobserve(entry.target)
          }
        }
      },
      { rootMargin: '0px 0px -5% 0px', threshold: 0 },
    )
    for (const element of elements) {
      if (!element.classList.contains('is-visible')) observer.observe(element)
    }

    return () => {
      observer.disconnect()
      root.classList.remove('home-reveal-ready')
    }
  }, [])
}
