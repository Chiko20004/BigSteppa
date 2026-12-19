import { AppDataProvider } from './app/AppDataProvider'
import { LibraryProvider } from './app/Library'
import { LiveWorkoutBar } from './app/LiveWorkoutBar'
import { TabBar } from './app/TabBar'
import { useTab } from './app/tabs'
import { useWorkoutLauncher, WorkoutLauncherProvider } from './app/WorkoutLauncher'
import { SignIn } from './auth/SignIn'
import { useAuth } from './auth/useAuth'
import { FoodScreen } from './screens/food/FoodScreen'
import { HomeScreen } from './screens/home/HomeScreen'
import { ProgressScreen } from './screens/progress/ProgressScreen'
import { TrainScreen } from './screens/train/TrainScreen'

export default function App() {
  const auth = useAuth()

  if (auth.status === 'loading') return null
  if (auth.status === 'signedOut') {
    return (
      <main className="flex min-h-dvh items-center p-6 pt-[var(--safe-top)]">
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
  return (
    <LibraryProvider>
      <WorkoutLauncherProvider>
        <Tabs />
      </WorkoutLauncherProvider>
    </LibraryProvider>
  )
}

function Tabs() {
  const [tab, setTab] = useTab()
  const { active } = useWorkoutLauncher()

  return (
    <>
      <main
        className={`mx-auto min-h-dvh max-w-lg pt-[var(--safe-top)] ${
          active ? 'pb-[calc(var(--tabbar-room)+76px)]' : 'pb-[calc(var(--tabbar-room)+16px)]'
        }`}
      >
        <div key={tab} className="animate-rise">
          {tab === 'home' && <HomeScreen onNavigate={setTab} />}
          {tab === 'train' && <TrainScreen />}
          {tab === 'food' && <FoodScreen />}
          {tab === 'progress' && <ProgressScreen />}
        </div>
      </main>
      <TabBar current={tab} onChange={setTab}>
        <LiveWorkoutBar />
      </TabBar>
    </>
  )
}
