/**
 * Colour rules: an ordered list of `{ when, hue }`, where `when` names dotted paths on a card, each with predicates its
 * value must pass, and `hue` is the colour of the first rule whose every path passes. A rule the settings hold in a
 * shape these functions don't read is skipped with the reason, so one bad rule costs only itself.
 */

export const HUE = /^(teal|violet|rose|gold|olive|steel|plum|moss|sand|coral|#[0-9a-fA-F]{6})$/

export const PREDICATES = ['equals', 'prefix', 'matches'] as const

type Test = (value: unknown) => boolean

/** A rule read and ready to match: its place in the settings' list, its colour, and a test per path. */
export type Compiled = { index: number; hue: string; tests: { path: string[]; test: Test }[] }

/** Why the rule at `index` is skipped. */
export type Problem = { index: number; message: string }

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/** A predicate's test, or why its argument doesn't make one. */
const predicate = (name: string, arg: unknown): Test | string => {
  if (name === 'equals') {
    if (typeof arg !== 'string' && typeof arg !== 'number' && typeof arg !== 'boolean') return 'equals takes a string, a number or a boolean'
    return (value) => value === arg
  }
  if (name === 'prefix') {
    if (typeof arg !== 'string') return 'prefix takes a string'
    return (value) => typeof value === 'string' && value.startsWith(arg)
  }
  if (name === 'matches') {
    if (typeof arg !== 'string') return 'matches takes a regular expression as a string'
    let re: RegExp
    try {
      re = new RegExp(arg, 'u')
    } catch (err) {
      return `matches is no regular expression: ${(err as Error).message}`
    }
    return (value) => typeof value === 'string' && re.test(value)
  }
  return `${name} is no predicate: the predicates are ${PREDICATES.join(', ')}`
}

/** One path's test, every predicate of it passing, or why it makes none. */
const pathTest = (path: string, predicates: unknown): { path: string[]; test: Test } | string => {
  const parts = path.split('.')
  if (parts.some((p) => p === '')) return `the path "${path}" has an empty part: write it as x.titles.title`
  if (!isRecord(predicates)) return `${path} takes an object of predicates, such as { "prefix": "Coordinator:" }`
  const names = Object.keys(predicates)
  if (!names.length) return `${path} names no predicate: the predicates are ${PREDICATES.join(', ')}`
  const tests: Test[] = []
  for (const name of names) {
    const test = predicate(name, predicates[name])
    if (typeof test === 'string') return `${path}: ${test}`
    tests.push(test)
  }
  return { path: parts, test: (value) => tests.every((t) => t(value)) }
}

/** One rule read, or why it is skipped. */
const compileOne = (rule: unknown, index: number): Compiled | string => {
  if (!isRecord(rule)) return 'a rule is an object: { "when": { "<path>": { "<predicate>": … } }, "hue": "<hue>" }'
  const extra = Object.keys(rule).filter((k) => k !== 'when' && k !== 'hue')
  if (extra.length) return `${extra.join(', ')}: a rule holds only when and hue`
  if (typeof rule.hue !== 'string' || !HUE.test(rule.hue)) return `hue ${JSON.stringify(rule.hue)} is none of teal, violet, rose, gold, olive, steel, plum, moss, sand, coral, nor #rrggbb`
  if (!isRecord(rule.when) || !Object.keys(rule.when).length) return 'when names no path: name at least one, such as { "x.roles.role": { "equals": "reviewer" } }'
  const tests: Compiled['tests'] = []
  for (const [path, predicates] of Object.entries(rule.when)) {
    const test = pathTest(path, predicates)
    if (typeof test === 'string') return test
    tests.push(test)
  }
  return { index, hue: rule.hue, tests }
}

/** The settings' rules read: those that match in their order, and a problem for each one skipped. */
export const compileRules = (rules: readonly unknown[]): { rules: Compiled[]; problems: Problem[] } => {
  const compiled: Compiled[] = []
  const problems: Problem[] = []
  rules.forEach((rule, index) => {
    const c = compileOne(rule, index)
    if (typeof c === 'string') problems.push({ index, message: c })
    else compiled.push(c)
  })
  return { rules: compiled, problems }
}

/** The value at a dotted path, through own keys only; none where a step is missing or not an object. */
export const valueAt = (value: unknown, path: readonly string[]): unknown => {
  let at = value
  for (const key of path) {
    if (typeof at !== 'object' || at === null || !Object.hasOwn(at, key)) return undefined
    at = (at as Record<string, unknown>)[key]
  }
  return at
}

/** The first rule whose every path passes on `card`, or none. */
export const firstMatch = (rules: readonly Compiled[], card: unknown): Compiled | undefined =>
  rules.find((rule) => rule.tests.every(({ path, test }) => test(valueAt(card, path))))
