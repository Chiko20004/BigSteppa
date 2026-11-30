/**
 * Firestore write promises only resolve once the server confirms the write,
 * which never happens while offline. The on-device cache and every listener
 * update instantly though, so the UI must never wait on a write: it fires the
 * write and moves on. Failures (e.g. a security rule rejection) land here.
 */
export function fireAndForget(write: Promise<unknown>, what: string): void {
  write.catch((error: unknown) => {
    console.error(`Sync failed: ${what}`, error)
  })
}
