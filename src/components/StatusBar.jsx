// Empty strip that reserves the phone status-bar space (no mock time, signal, Wi-Fi or battery).
// `fixed` stays pinned over the screen while content scrolls; `spacer` is the
// invisible in-flow copy that keeps each screen's layout unchanged.
export function StatusBar({fixed, spacer}) {
  return (
    <div
      className={'screen-status' + (fixed ? ' status-fixed' : '') + (spacer ? ' status-spacer' : '')}
      aria-hidden="true"></div>
  )
}
