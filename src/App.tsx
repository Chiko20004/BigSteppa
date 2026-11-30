import { ConnectionCheck } from './auth/ConnectionCheck'
import { SignIn } from './auth/SignIn'
import { useAuth } from './auth/useAuth'

export default function App() {
  const auth = useAuth()

  return (
    <main className="flex min-h-dvh items-center bg-neutral-950 p-6">
      {auth.status === 'signedOut' && <SignIn />}
      {auth.status === 'signedIn' && <ConnectionCheck user={auth.user} />}
    </main>
  )
}
