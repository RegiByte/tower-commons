/**
 * Worker colours: a colour on each worker's card. In order: the colour set by hand (the newest `hue` fact over the
 * worker's lineage, so it outlives a retitle and a resume), else the settings' colour for its exact title, else a named
 * hue picked from its title's words, so the same title is always the same colour. The title is the one Titles publishes
 * when it runs, else the opening line of the worker's first prompt. A worker with no title and no colour set by hand has
 * no colour.
 */
import type { Card } from '/lib/board.js'
import type { FoldCtx, Start } from '/lib/extension.js'
import { HUES } from '/lib/design.js'

type Settings = { look: 'swatch' | 'wash'; hues: Record<string, string> }
type TitlesPart = { title?: string } | undefined

const NAMES = Object.keys(HUES)

/** A named hue from a title's words: lowercased and squeezed, so "PR lander" and "pr  lander" match. */
const hueOfTitle = (title: string): string => {
  let hash = 2166136261
  for (const ch of title.toLowerCase().replace(/\s+/g, ' ').trim()) hash = Math.imul(hash ^ ch.codePointAt(0)!, 16777619)
  return NAMES[(hash >>> 0) % NAMES.length]
}

const foldCard = (card: Card & { x?: { titles?: TitlesPart } }, { settings, own }: FoldCtx) => {
  const { look, hues } = settings as Settings
  const fact = own.facts?.findLast((f) => f.name === 'hue')
  const byHand = fact?.value as string | null | undefined
  if (byHand) return { hue: { hue: byHand, look }, x: { from: 'hand', ...(fact!.by !== undefined && { by: fact!.by }) } }
  const title = card.x?.titles?.title ?? card.opening
  if (!title) return {}
  return Object.hasOwn(hues, title) ? { hue: { hue: hues[title], look }, x: { from: 'setting' } } : { hue: { hue: hueOfTitle(title), look }, x: { from: 'title' } }
}

const start: Start = () => ({ folds: { card: foldCard } })

export default start
