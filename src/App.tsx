import { AppDataProvider } from './app/AppDataProvider'
import { TabBar } from './app/TabBar'
import { useTab } from './app/tabs'
import { WorkoutLauncherProvider } from './app/WorkoutLauncher'
import { SignIn } from './auth/SignIn'
import { useAuth } from './auth/useAuth'
import { ComingNext } from './screens/ComingNext'
import { HomeScreen } from './screens/home/HomeScreen'
import { TrainScreen } from './screens/train/TrainScreen'

export default function App() {
  const auth = useAuth()

  if (auth.status === 'loading') return null
  if (auth.status === 'signedOut') {
    return (
      <main className="flex min-h-dvh items-center p-6">
        <SignIn />
      </main>
    )
  }
  return (
    <AppDataProvider uid={auth.user.uid}>
      <Shell />
    </AppDataProvider>
  )
}

function Shell() {
  const [tab, setTab] = useTab()

  return (
    <WorkoutLauncherProvider>
      <main className="mx-auto min-h-dvh max-w-lg pt-[env(safe-area-inset-top)] pb-[calc(76px+env(safe-area-inset-bottom))]">
        {tab === 'home' && <HomeScreen onNavigate={setTab} />}
        {tab === 'train' && <TrainScreen />}
        {tab === 'food' && (
          <ComingNext title="Food" text="Food logging is next on the build list: search, barcode scanning and photo estimates." />
        )}
        {tab === 'progress' && (
          <ComingNext title="Progress" text="Charts, two-date comparisons and your weight trend arrive once logging is in." />
        )}
      </main>
      <TabBar current={tab} onChange={setTab} />
    </WorkoutLauncherProvider>
  )
}
