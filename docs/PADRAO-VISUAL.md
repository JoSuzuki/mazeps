# Padrão visual do Mazeps

Guia para manter o site consistente. Vale para qualquer mudança nova, feita por pessoas ou por IA.

## Cores

Use **somente** os tokens do tema. Eles mudam sozinhos nos temas Flamingo, Pégaso e Dourado.

| Token | Uso |
| --- | --- |
| `background` | Fundo da página |
| `foreground` | Texto, ícones e bordas sobre o fundo (igual a `on-background`) |
| `surface` | Fundo de cards (fundo levemente destacado) |
| `primary` / `on-primary` | Botões principais, ícones em destaque, links importantes |
| `accent` / `on-accent` | Etiquetas de destaque (contagem regressiva, "novo") |
| `secondary` / `on-secondary` | Botões secundários antigos |
| `success`, `warning`, `error` (+ `on-*`) | Mensagens de estado |

Regras:

- Nada de cores fixas (`#fff`, `text-white`, `bg-green-100`...) em telas novas. Exceção: artes e ilustrações.
- Para versões mais fracas, use opacidade: `text-foreground/70`, `border-foreground/15`, `bg-foreground/5`.
- Bordas sutis: `border-foreground/15`. Texto secundário: `text-foreground/60` a `/75`.
- Os tokens são definidos em `app/app.css` (`@theme inline` + blocos `[data-theme=...]`).

## Fontes

Só duas:

- **Farmshow** (`font-brand`): títulos, nomes e números de destaque.
- **Inter** (padrão do site): todo o resto.

Não adicione outras fontes.

## Componentes

As classes padrão ficam em `app/components/ui/ui-styles.ts`. Importe de lá:

| Constante | Uso |
| --- | --- |
| `UI_CARD` | Card de seção (`rounded-3xl`, borda sutil, `bg-surface`, sombra suave) |
| `UI_CARD_ITEM` | Item dentro de card (linhas de lista) |
| `UI_BUTTON_PRIMARY` | Ação principal (pílula cheia) |
| `UI_BUTTON_GHOST` | Ação secundária (pílula com contorno) |
| `UI_CHIP` / `UI_CHIP_ACCENT` | Etiquetas |
| `UI_ICON_BADGE` | Quadrado com ícone (+ tamanho, ex.: `h-10 w-10`) |
| `UI_PAGE_TITLE` / `UI_SECTION_TITLE` / `UI_EYEBROW` | Títulos |
| `UI_INPUT` | Campos de formulário (já usado em `TextInput` e `NumberInput`) |

Componentes prontos: `Button`, `LinkButton`, `Link`, `TextInput`, `NumberInput`, `Table`.
Ícones: `app/components/home/home-icons.tsx` (traço estilo Lucide, herdam a cor do texto).

## Formas e espaçamento

- Arredondamento: cards `rounded-3xl`, itens `rounded-2xl`, botões `rounded-full`, campos `rounded-xl`.
- Entre seções de uma página: `gap-12` (celular) / `gap-16` (telas maiores).
- Largura máxima do conteúdo: `max-w-5xl` (páginas largas) ou `max-w-2xl` (formulários e leitura).

## Movimento

- Animações curtas (150–700 ms) e suaves (`cubic-bezier(0.22, 1, 0.36, 1)`).
- Sempre respeite `prefers-reduced-motion` (já tratado globalmente em `app/app.css`).
- Nada que atrase o primeiro carregamento: animações começam depois que a página aparece.
- Transição entre páginas: use `viewTransition` nos `Link`.

## Carregamento

A tela de carregamento com o mascote (`app/components/page-loading/`) aparece sozinha em navegações lentas. Não crie outros spinners de página inteira.
