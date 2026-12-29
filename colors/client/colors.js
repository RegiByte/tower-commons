/**
 * Worker colours' one command, Set colour…: a modal dialog on a fine pointer and a bottom sheet on touch, offering
 * "Automatic, from your settings or its title", the ten named hues and Custom… as one radio group, then Save and Cancel.
 * Custom shows the browser's own colour picker beside a hex field, with the colour as it will draw on a dark card and a
 * light one. Save writes the worker's `colors.hue` fact through its door; Automatic writes null, giving back the colour
 * from the settings or the title.
 */
import '/lib-ui/dialog.js'
import '/lib-ui/drawer.js'
import { hueOn, HUES, palettes } from '/lib/design.js'
import { esc } from '/lib/words.js'

const STYLE = `.colors-form { display: grid; gap: var(--sp-l); min-width: min(340px, 100%); }
.colors-form fieldset { margin: 0; padding: 0; border: 0; display: grid; gap: var(--sp-2xs); }
.colors-form legend { padding: 0 0 var(--sp-xs); color: var(--muted); font-size: var(--fs-s); }
.colors-form .opt { position: relative; display: flex; align-items: center; gap: var(--sp-m); min-height: var(--control); padding: 0 var(--sp-m); border-radius: var(--radius-control); cursor: pointer; }
.colors-form .opt:hover { background: var(--panel-2); }
.colors-form .opt:has(input:checked) { background: var(--selected-fill); font-weight: 600; }
.colors-form .opt:focus-within { outline: 2px solid var(--focus, var(--ink)); outline-offset: -2px; }
.colors-form .opt input { position: absolute; opacity: 0; inset: 0; margin: 0; cursor: pointer; }
.colors-form .chip { flex: none; width: 1em; height: 1em; border-radius: var(--radius-s); background: var(--hue); }
.colors-form .chip.auto { background: conic-gradient(${Object.values(HUES).join(', ')}); }
.colors-form .custom { display: flex; flex-wrap: wrap; align-items: center; gap: var(--sp-m); padding-inline: var(--sp-m); }
.colors-form .custom[hidden] { display: none; }
.colors-form .custom input[type=text] { width: 8ch; font: var(--fs-m) var(--mono); }
.colors-form .previews { display: flex; gap: var(--sp-m); }
.colors-form .preview { display: flex; align-items: center; gap: var(--sp-xs); padding: var(--sp-xs) var(--sp-m); border-radius: var(--radius-control); font-size: var(--fs-s); }
.colors-form .why { margin: 0; color: var(--muted); font-size: var(--fs-s); }
.colors-form footer { display: flex; justify-content: flex-end; gap: var(--sp-m); }
@media (pointer: coarse) { .colors-form .opt { min-height: 44px; } .colors-form footer button { min-height: 44px; } }`

/** A colour as a dark card and a light one draw it, on Default's panels. */
const previewsHtml = (hex) =>
  ['dark', 'light']
    .map((scheme) => {
      const { panel, panel2, ink } = palettes[scheme]
      return `<span class="preview" style="background:${panel};color:${ink}"><span class="chip" style="--hue:${hueOn(hex, [panel, panel2])}"></span>In ${scheme}</span>`
    })
    .join('')

/** Who set the worker's colour, in words, from what the fold published. */
const sourceLine = (part, nameOf) => {
  if (!part) return 'No colour yet: give it a title, or pick one.'
  if (part.from === 'title') return 'Automatic, from its title.'
  if (part.from === 'setting') return 'From the colour your settings give its title.'
  if (part.from === 'rule') return `From rule ${part.rule} of your settings.`
  return part.by === 'user' ? 'Set by you.' : part.by ? `Set by ${nameOf(part.by) ?? 'a worker'}.` : 'Set by hand.'
}

/** The form's html: the current choice checked, Custom's hex when the hand-set colour is one. */
const formHtml = (callsign, current, hex, line) => {
  const opt = (value, label, chip) =>
    `<label class="opt">${chip}<input type="radio" name="hue" value="${value}"${value === current ? ' checked' : ''}>${esc(label)}</label>`
  return `<form class="colors-form" method="dialog"><style>${STYLE}</style>
    <fieldset><legend>${esc(callsign)}'s colour</legend>
      ${opt('auto', 'Automatic, from your settings or its title', '<span class="chip auto" aria-hidden="true"></span>')}
      ${Object.keys(HUES).map((name) => opt(name, name[0].toUpperCase() + name.slice(1), `<span class="chip" aria-hidden="true" style="--hue:${HUES[name]}"></span>`)).join('')}
      ${opt('custom', 'Custom…', `<span class="chip" aria-hidden="true" style="--hue:${hex}"></span>`)}
    </fieldset>
    <div class="custom"${current === 'custom' ? '' : ' hidden'}>
      <input type="color" value="${hex}" aria-label="Custom colour">
      <input type="text" value="${hex}" aria-label="Custom colour as hex" pattern="#[0-9a-fA-F]{6}" maxlength="7" spellcheck="false">
      <span class="previews" aria-live="polite">${previewsHtml(hex)}</span>
    </div>
    <p class="why">${esc(line)}</p>
    <footer><button type="button" class="secondary" value="cancel">Cancel</button><button type="submit" class="primary">Save</button></footer>
  </form>`
}

/** Opens the form in a dialog or a sheet; answers the fact's new value (a hue, or null for Automatic), or undefined on cancel. */
const ask = (callsign, current, hex, line) =>
  new Promise((resolve) => {
    const sheet = matchMedia('(pointer: coarse)').matches
    const shell = document.createElement(sheet ? 'tower-drawer' : 'tower-dialog')
    shell.setAttribute('label', 'Set colour')
    shell.setAttribute('data-owned', 'children')
    if (!sheet) shell.setAttribute('size', 'fit')
    document.body.append(shell)
    let answer
    const finish = () => {
      shell.open = false
      shell.remove()
      resolve(answer)
    }
    requestAnimationFrame(() => {
      shell.body.innerHTML = formHtml(callsign, current, hex, line)
      const form = shell.body.querySelector('form')
      const custom = form.querySelector('.custom')
      const [picker, field] = custom.querySelectorAll('input')
      const customChip = form.querySelector('input[value=custom]').previousElementSibling
      const show = (value) => {
        if (!/^#[0-9a-f]{6}$/i.test(value)) return
        picker.value = field.value = value.toLowerCase()
        customChip.style.setProperty('--hue', value)
        custom.querySelector('.previews').innerHTML = previewsHtml(value)
      }
      form.addEventListener('change', (e) => {
        if (e.target.name === 'hue') custom.hidden = e.target.value !== 'custom'
      })
      picker.addEventListener('input', () => show(picker.value))
      field.addEventListener('input', () => show(field.value))
      form.querySelector('button[value=cancel]').addEventListener('click', finish)
      form.addEventListener('submit', (e) => {
        e.preventDefault()
        const picked = new FormData(form).get('hue')
        if (picked === 'custom' && !field.checkValidity()) return field.reportValidity()
        answer = picked === 'auto' ? null : picked === 'custom' ? field.value.toLowerCase() : picked
        finish()
      })
      shell.addEventListener('openchange', (e) => {
        if (e.target === shell && !e.detail.value) finish()
      })
      shell.open = true
      form.querySelector('input[name=hue]:checked')?.focus()
    })
  })

/** Sets the worker's colour by hand, or gives back the automatic one. */
export async function set({ tower, board, target }) {
  const card = target.value
  const part = card.x?.colors
  const hand = part?.from === 'hand' ? board.adds[`card:${card.id}`]?.hue?.hue : undefined
  const current = hand === undefined ? 'auto' : Object.hasOwn(HUES, hand) ? hand : 'custom'
  const hex = hand?.startsWith('#') ? hand : '#ffd700'
  const nameOf = (id) => board.floors.flatMap((f) => f.cards).find((c) => c.id === id)?.callsign
  const value = await ask(card.callsign, current, hex, sourceLine(part, nameOf))
  if (value === undefined) return
  const reply = await tower.call('colors/facts/hue', { session: card.id, value })
  if (reply?.t === 'error') throw new Error(reply.message)
}
