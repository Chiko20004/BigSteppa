import { PlateFace } from '../ui/Plate'
import { FirebaseError } from 'firebase/app'
import { signInWithEmailAndPassword } from 'firebase/auth'
import { useState, type FormEvent } from 'react'
import { auth } from '../lib/firebase'

function messageFor(error: unknown): string {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case 'auth/invalid-credential':
      case 'auth/invalid-email':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Wrong email or password.'
      case 'auth/too-many-requests':
        return 'Too many attempts. Wait a minute and try again.'
      case 'auth/network-request-failed':
        return 'No connection. The first sign-in needs internet.'
    }
  }
  return 'Sign-in failed. Try again.'
}

export function SignIn() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password)
    } catch (err) {
      setError(messageFor(err))
    } finally {
      setBusy(false)
    }
  }

  const input =
    'w-full h-[54px] rounded-2xl border border-transparent bg-iron-2 px-4 text-[17px] outline-none placeholder:text-muted/60 focus:border-muted'

  return (
    <form onSubmit={submit} className="mx-auto flex w-full max-w-sm flex-col gap-3">
      <PlateFace
        color="var(--color-plate-red)"
        fraction={1}
        marking="BigSteppa"
        className="animate-plate-load mx-auto mb-6 w-[62%]"
      >
        <span className="display text-[44px] italic">BS</span>
      </PlateFace>
      <h1 className="display text-center text-[64px] italic">BigSteppa</h1>
      <p className="mb-6 text-center text-muted">Sign in to pick up where you left off.</p>
      <input
        className={input}
        type="email"
        autoComplete="email"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <input
        className={input}
        type="password"
        autoComplete="current-password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
      />
      {error && <p className="text-[15px] text-plate-yellow">{error}</p>}
      <button
        type="submit"
        disabled={busy}
        className="mt-2 press h-[58px] rounded-full bg-chalk text-[17px] font-bold text-iron disabled:opacity-50"
      >
        {busy ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  )
}
