/* A small event channel, so one module can report what happened without knowing who listens.
   The ledger announces every spend, credit and gift here. In production this becomes the server's event stream. */

export function createBus() {
  const handlers = new Map()
  return {
    on(type, handler) {
      if (!handlers.has(type)) handlers.set(type, new Set())
      handlers.get(type).add(handler)
      return () => handlers.get(type).delete(handler)
    },
    emit(type, detail) {
      ;[...(handlers.get(type) || [])].forEach(handler => {
        try {
          handler(detail)
        } catch {
          /* one listener failing must not stop the others */
        }
      })
    }
  }
}

export const bus = createBus()
