import { findCard } from '/lib/board.js'

const statusMessage = ({ callsign, status }) => {
  if (status === 'blocked') return `${callsign} needs your attention to finish starting`
  if (['failed', 'lost', 'exited'].includes(status)) return `${callsign} could not start (${status})`
  return `${callsign} is ready`
}

const notifyWhenReady = (tower, kit, id) => {
  const stop = tower.subscribe((board) => {
    const card = findCard(board, id)
    if (!card || card.status === 'booting') return
    // subscribe delivers the current board before it returns the unsubscribe function.
    queueMicrotask(() => stop())
    const notice = kit.notice(statusMessage(card), { label: 'Dismiss', run: () => notice.close() })
  })
}

export function hire({ tower, target, kit }) {
  if (!kit.hire) return kit.toast('Hire for this needs a tower and renderer with CommandKit.hire. Update the tower and reload.')
  const message = `m${target.value.n}`
  const opened = kit.hire({
    prompt: `Look up message ${message} with \`tower m read ${message}\` and act on what it says.`,
    from: { subject: target.key, title: message },
    started: (id) => notifyWhenReady(tower, kit, id),
  })
  if (!opened) kit.toast('Finish the open hire or check that a floor can start workers.')
}
