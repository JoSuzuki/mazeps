/** Tamanho máximo da dica no código-fonte de uma fase. */
export const SOURCE_COMMENT_MAX = 2000

/** Marca que identifica o comentário da dica no topo do documento. */
const MARKER = 'DICA'

/** Texto do formulário → valor salvo (vazio vira null). */
export function parseSourceComment(raw: FormDataEntryValue | null) {
  const text = String(raw ?? '')
    .replace(/\r\n/g, '\n')
    .trim()
    .slice(0, SOURCE_COMMENT_MAX)
  return text === '' ? null : text
}

/**
 * Miolo do comentário, numa moldura para chamar atenção no Ctrl+U.
 * Um "--" no texto poderia fechar o comentário antes da hora (e mostrar o
 * resto na página), então vira "- -".
 */
export function sourceCommentData(text: string) {
  let safe = text
  while (safe.includes('--')) safe = safe.replace(/--/g, '- -')
  const lines = safe.split('\n').map((line) => line.trimEnd())
  const width = Math.min(
    72,
    Math.max(24, ...lines.map((line) => line.length + 4)),
  )
  const rule = `  ${'='.repeat(width)}`
  return [
    '',
    rule,
    `    ${MARKER}`,
    rule,
    ...lines.map((line) => (line ? `    ${line}` : '')),
    rule,
    '',
  ].join('\n')
}

/** Comentário completo, para ir no começo do HTML da página. */
export function toHtmlComment(text: string) {
  return `<!--${sourceCommentData(text)}-->\n`
}

/** O comentário da dica que está no topo do documento (se houver). */
export function findSourceCommentNode(doc: Document) {
  for (const node of Array.from(doc.childNodes)) {
    if (
      node.nodeType === Node.COMMENT_NODE &&
      (node as Comment).data.includes(`    ${MARKER}\n`)
    ) {
      return node as Comment
    }
  }
  return null
}

/** Procura a dica da fase nos dados dos loaders da página. */
export function sourceCommentFromLoaderData(loaderData: unknown) {
  if (!loaderData || typeof loaderData !== 'object') return null
  for (const value of Object.values(loaderData)) {
    const comment = (value as { phase?: { sourceComment?: unknown } } | null)
      ?.phase?.sourceComment
    if (typeof comment === 'string' && comment.trim()) return comment
  }
  return null
}
