import { findCard } from '/lib/board.js'
import { wireSpawn } from '/lib/spawn.js'
import { esc } from '/lib/words.js'

const notifyWhenReady = (tower, kit, id) => {
  const stop = tower.subscribe((board) => {
    const card = findCard(board, id)
    if (!card || card.status === 'booting') return
    // subscribe delivers the current board before it returns the unsubscribe function.
    queueMicrotask(() => stop())
    const failed = ['failed', 'lost', 'exited'].includes(card.status)
    const message = failed ? `${card.callsign} could not start (${card.status})` : `${card.callsign} is ready`
    const notice = kit.notice(message, { label: 'Dismiss', run: () => notice.close() })
  })
}

export function hire({ tower, board, target, kit }) {
  const dialog = document.createElement('dialog')
  dialog.setAttribute('aria-label', 'New worker')
  dialog.className = 'spawn'
  Object.assign(dialog.style, { padding: '0', width: 'fit-content', maxWidth: 'none', maxHeight: 'none', background: 'var(--panel)', color: 'var(--ink)', border: '1px solid var(--line)', borderRadius: 'var(--radius-card)' })
  document.body.append(dialog)

  const removeIfClosed = () => {
    if (spawn.state().t === 'closed') dialog.remove()
  }
  const started = (id) => {
    removeIfClosed()
    notifyWhenReady(tower, kit, id)
  }
  let saving = false
  const spawn = wireSpawn(dialog, {
    board: () => board,
    run: (call, body) => tower.run(call, body),
    sign: (floor) => esc(floor.name),
    upload: (name, data) => tower.call('upload', { name, data }).then((r) => r.path),
    unsent: (words) => {
      saving = true
      return tower.call('spawn/unsent', words).finally(() => {
        saving = false
        // The form reopens on the same dialog if no keeper could save the edits.
        setTimeout(removeIfClosed, 0)
      })
    },
    dismissed: () => {
      if (!saving) dialog.remove()
    },
    shown: () => {},
    started,
    startedBehind: started,
    toast: kit.toast,
  })
  const message = `m${target.value.n}`
  const text = `Look up message ${message} with \`tower m read ${message}\` and act on what it says.`
  spawn.dispatch({ type: 'open', text, from: { subject: target.key, title: message, text } })
}
