/**
 * Worker colours: a colour on each worker's card. In order: the colour set by hand (the newest `hue` fact over the
 * worker's lineage, so it outlives a retitle and a resume), else the settings' colour for its exact title, else the
 * first of the settings' rules that matches the card, else a named hue picked from its title's words, so the same title
 * is always the same colour. The title is the one Titles publishes when it runs, else the opening line of the worker's
 * first prompt. A worker no rule matches, with no title and no colour set by hand, has no colour.
 *
 * A rule the settings hold in a shape `compileRules` doesn't read is skipped, and said as an ask: on the board for the
 * system's settings, on the floor for a floor's own rules.
 */
import type { Board, Card } from '/lib/board.js'
import type { Ask, FoldCtx, Start } from '/lib/extension.js'
import { HUES } from '/lib/design.js'
import { compileRules, firstMatch, type Problem } from './rules.ts'

type Settings = { look: 'title' | 'wash' | 'swatch'; head: boolean; hues: Record<string, string>; rules: unknown[] }
type TitlesPart = { title?: string } | undefined
type Floor = Board['floors'][number]

const NAMES = Object.keys(HUES)

/** Hues a title's words never land on: coral and rose sit near the red a card that needs you is drawn in. */
const AVOIDED = new Set(['coral', 'rose'])

/** What a title that would land on an avoided hue picks from instead. */
const PICKABLE = NAMES.filter((name) => !AVOIDED.has(name))

/**
 * A named hue from a title's words: lowercased and squeezed, so "PR lander" and "pr  lander" match. A title that lands on
 * coral or rose picks again among the others; those two stay for a colour set by hand, in settings or by a rule.
 */
const hueOfTitle = (title: string): string => {
  let hash = 2166136261
  for (const ch of title.toLowerCase().replace(/\s+/g, ' ').trim()) hash = Math.imul(hash ^ ch.codePointAt(0)!, 16777619)
  const picked = NAMES[(hash >>> 0) % NAMES.length]
  return AVOIDED.has(picked) ? PICKABLE[(hash >>> 0) % PICKABLE.length] : picked
}

const compiled = new WeakMap<readonly unknown[], ReturnType<typeof compileRules>>()

/** The rules read once per settings value, every card of a board reading the same. */
const rulesOf = (rules: readonly unknown[]) => {
  let c = compiled.get(rules)
  if (!c) compiled.set(rules, (c = compileRules(rules)))
  return c
}

const foldCard = (card: Card & { x?: { titles?: TitlesPart } }, { settings, own }: FoldCtx) => {
  const { look, head, hues, rules } = settings as Settings
  const drawn = { look, ...(head && { head }) }
  const fact = own.facts?.findLast((f) => f.name === 'hue')
  const byHand = fact?.value as string | null | undefined
  if (byHand) return { hue: { hue: byHand, ...drawn }, x: { from: 'hand', ...(fact!.by !== undefined && { by: fact!.by }) } }
  const title = card.x?.titles?.title ?? card.opening
  if (title && Object.hasOwn(hues, title)) return { hue: { hue: hues[title], ...drawn }, x: { from: 'setting' } }
  const rule = firstMatch(rulesOf(rules).rules, card)
  if (rule) return { hue: { hue: rule.hue, ...drawn }, x: { from: 'rule', rule: rule.index } }
  return title ? { hue: { hue: hueOfTitle(title), ...drawn }, x: { from: 'title' } } : {}
}

/** An ask per skipped rule, naming it by its path in the config. */
const asksOf = (problems: Problem[], at: string, subject: string, since: number): Ask[] =>
  problems.map(({ index, message }) => ({
    key: `${subject}/rules.${index}`,
    subject,
    title: `Colour rule ${index} is skipped`,
    hint: `${at}.rules.${index}: ${message}. The other rules still apply.`,
    since,
    sound: 'offer',
    actions: [],
  }))

const start: Start = (ctx) => {
  const since = Date.now()
  const system = (ctx.settings as Settings).rules
  const systemText = JSON.stringify(system)
  return {
    folds: {
      card: foldCard,
      board: () => ({ asks: asksOf(rulesOf(system).problems, 'extensions.colors.settings', 'board', since) }),
      floor: (floor: Floor, { settings }: FoldCtx) => {
        const { rules } = settings as Settings
        if (JSON.stringify(rules) === systemText) return {}
        return { asks: asksOf(rulesOf(rules).problems, `projects.${floor.id}.extensions.colors.settings`, `floor:${floor.id}`, since) }
      },
    },
  }
}

export default start
