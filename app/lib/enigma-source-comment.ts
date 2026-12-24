/** Tamanho máximo da dica no código-fonte de uma fase. */
export const SOURCE_COMMENT_MAX = 2000

/** Texto do formulário → valor salvo (vazio vira null). */
export function parseSourceComment(raw: FormDataEntryValue | null) {
  const text = String(raw ?? '')
    .replace(/\r\n/g, '\n')
    .trim()
    .slice(0, SOURCE_COMMENT_MAX)
  return text === '' ? null : text
}

/**
 * Comentário HTML seguro. Um "--" dentro do texto poderia fechar o
 * comentário antes da hora (e mostrar o resto na página), então vira "- -".
 */
export function toHtmlComment(text: string) {
  let safe = text
  while (safe.includes('--')) safe = safe.replace(/--/g, '- -')
  return `<!-- ${safe} -->`
}
