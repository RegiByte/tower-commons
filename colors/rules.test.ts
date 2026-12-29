import { test } from 'node:test'
import assert from 'node:assert/strict'
import { compileRules, firstMatch, valueAt } from './rules.ts'

const card = (title?: string, role?: string) => ({ callsign: 'RIGEL-68', project: 'lab', x: { ...(title && { titles: { title } }), ...(role && { roles: { role } }) } })

const match = (rules: unknown[], c: unknown) => {
  const { rules: compiled, problems } = compileRules(rules)
  assert.deepEqual(problems, [])
  return firstMatch(compiled, c)
}

test('prefix and equals match their paths, the first matching rule winning', () => {
  const rules = [
    { when: { 'x.titles.title': { prefix: 'Coordinator:' } }, hue: 'gold' },
    { when: { 'x.roles.role': { equals: 'reviewer' } }, hue: 'violet' },
  ]
  assert.equal(match(rules, card('Coordinator: wave 3', 'reviewer'))?.index, 0)
  assert.equal(match(rules, card('Review the lander', 'reviewer'))?.index, 1)
  assert.equal(match(rules, card('Review the lander', 'worker')), undefined)
  assert.equal(match(rules, card(undefined, 'reviewer'))?.hue, 'violet')
})

test('every path of a rule must match', () => {
  const rules = [{ when: { 'x.roles.role': { equals: 'worker' }, project: { equals: 'lab' } }, hue: '#123abc' }]
  assert.equal(match(rules, card('t', 'worker'))?.hue, '#123abc')
  assert.equal(match(rules, { ...card('t', 'worker'), project: 'other' }), undefined)
})

test('several predicates on one path must all pass', () => {
  const rules = [{ when: { callsign: { prefix: 'RIGEL', matches: '-\\d+$' } }, hue: 'teal' }]
  assert.equal(match(rules, card())?.hue, 'teal')
  assert.equal(match(rules, { callsign: 'RIGEL-X' }), undefined)
})

test('matches tests a regular expression anywhere in a string value', () => {
  const rules = [{ when: { 'x.titles.title': { matches: '(lander|landing)$' } }, hue: 'moss' }]
  assert.equal(match(rules, card('PR lander'))?.hue, 'moss')
  assert.equal(match(rules, card('lander of PRs')), undefined)
})

test('a missing path, an object or another type never matches a string predicate', () => {
  const rules = [
    { when: { 'x.nope.role': { equals: 'reviewer' } }, hue: 'rose' },
    { when: { x: { prefix: '' } }, hue: 'rose' },
    { when: { 'callsign.length': { equals: 8 } }, hue: 'rose' },
  ]
  assert.equal(match(rules, card('t', 'reviewer')), undefined)
})

test('a path reads own keys only', () => {
  assert.equal(valueAt({ a: {} }, ['a', 'constructor']), undefined)
  assert.equal(valueAt({ a: { b: 1 } }, ['a', 'b']), 1)
})

test('a malformed rule is skipped with the reason, the others kept in their places', () => {
  const { rules, problems } = compileRules([
    'gold',
    { when: { 'x.roles.role': { equals: 'reviewer' } }, hue: 'violet' },
    { when: { 'x.roles.role': { equals: 'worker' } }, hue: 'purple' },
    { when: {}, hue: 'gold' },
    { when: { 'x..role': { equals: 'a' } }, hue: 'gold' },
    { when: { callsign: 'RIGEL' }, hue: 'gold' },
    { when: { callsign: {} }, hue: 'gold' },
    { when: { callsign: { contains: 'R' } }, hue: 'gold' },
    { when: { callsign: { matches: '(' } }, hue: 'gold' },
    { when: { callsign: { equals: null } }, hue: 'gold' },
    { when: { callsign: { prefix: 1 } }, hue: 'gold' },
    { when: { callsign: { equals: 'a' } }, hue: 'gold', colour: 'x' },
  ])
  assert.deepEqual(rules.map((r) => r.index), [1])
  assert.deepEqual(problems.map((p) => p.index), [0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
  assert.match(problems.find((p) => p.index === 2)!.message, /"purple" is none of/)
  assert.match(problems.find((p) => p.index === 7)!.message, /contains is no predicate/)
  assert.match(problems.find((p) => p.index === 8)!.message, /no regular expression/)
})
