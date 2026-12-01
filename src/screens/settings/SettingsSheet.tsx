import { signOut } from 'firebase/auth'
import { ChevronRight, Minus, Plus } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useAppData } from '../../app/AppData'
import { backupSummary, type Backup } from '../../logic/backup'
import { clampRest, formatClock, REST_STEP_SECONDS } from '../../logic/restTimer'
import { fetchBackup, saveBackupFile } from '../../lib/backup'
import { auth } from '../../lib/firebase'
import { updateSettings } from '../../lib/settings'
import { Sheet } from '../../ui/Sheet'
import { GoalsSheet } from '../goals/GoalsSheet'
import { StepSyncSheet } from './StepSyncSheet'

type Export =
  | { state: 'idle' }
  | { state: 'preparing' }
  | { state: 'ready'; backup: Backup }
  | { state: 'saved' }
  | { state: 'error'; message: string }

export function SettingsSheet({ onClose }: { onClose: () => void }) {
  const { uid, today, settings } = useAppData()
  const [goals, setGoals] = useState(false)
  const [stepSync, setStepSync] = useState(false)
  const [exportState, setExport] = useState<Export>({ state: 'idle' })
  const [confirmSignOut, setConfirmSignOut] = useState(false)

  async function prepare() {
    setExport({ state: 'preparing' })
    try {
      setExport({ state: 'ready', backup: await fetchBackup(uid) })
    } catch {
      setExport({
        state: 'error',
        message: navigator.onLine
          ? 'The backup couldn’t be read. Try again in a moment.'
          : 'A backup needs a connection, so nothing gets missed. Try again with signal.',
      })
    }
  }

  async function save(backup: Backup) {
    const result = await saveBackupFile(backup, today)
    if (result !== 'cancelled') setExport({ state: 'saved' })
  }

  if (goals) return <GoalsSheet onClose={() => setGoals(false)} />
  if (stepSync) return <StepSyncSheet onClose={() => setStepSync(false)} />

  return (
    <Sheet title="Settings" onClose={onClose}>
      <div className="flex flex-col gap-8 pt-1">
        <Group title="Goals">
          <button type="button" onClick={() => setGoals(true)} className="flex w-full items-center justify-between px-4 py-3.5 text-left">
            <span>Calories, protein and body</span>
            <ChevronRight size={18} className="text-muted" aria-hidden="true" />
          </button>
        </Group>

        <Group title="Training">
          <Stepper
            label="Weekly target"
            hint="Sessions a week that keep your streak going."
            value={`${settings.weeklyTarget} a week`}
            onMinus={settings.weeklyTarget > 1 ? () => updateSettings(uid, { weeklyTarget: settings.weeklyTarget - 1 }) : undefined}
            onPlus={settings.weeklyTarget < 7 ? () => updateSettings(uid, { weeklyTarget: settings.weeklyTarget + 1 }) : undefined}
          />
          <Stepper
            label="Default rest"
            hint="For exercises without their own rest time."
            value={formatClock(settings.restSeconds)}
            onMinus={() => updateSettings(uid, { restSeconds: clampRest(settings.restSeconds - REST_STEP_SECONDS) })}
            onPlus={() => updateSettings(uid, { restSeconds: clampRest(settings.restSeconds + REST_STEP_SECONDS) })}
            divider
          />
          <button
            type="button"
            onClick={() => setStepSync(true)}
            className="flex w-full items-center justify-between border-t border-iron-3 px-4 py-3.5 text-left"
          >
            <span>
              <span className="block">Step sync</span>
              <span className="block text-[14px] text-muted">Steps from the Health app, via a shortcut.</span>
            </span>
            <ChevronRight size={18} className="text-muted" aria-hidden="true" />
          </button>
        </Group>

        <Group title="Your data">
          <div className="px-4 py-3.5">
            <p>Backup</p>
            <p className="mt-0.5 text-[14px] text-muted">
              Everything you’ve logged, in one file you keep: workouts, food, weigh-ins, saved foods and settings.
            </p>
            <div className="mt-3" aria-live="polite">
              {exportState.state === 'idle' && <SmallButton onClick={() => void prepare()}>Prepare backup</SmallButton>}
              {exportState.state === 'preparing' && <p className="text-[15px] text-muted">Reading your data…</p>}
              {exportState.state === 'ready' && (
                <>
                  <p className="mb-3 text-[15px]">{backupSummary(exportState.backup)}.</p>
                  <SmallButton primary onClick={() => void save(exportState.backup)}>
                    Save file
                  </SmallButton>
                </>
              )}
              {exportState.state === 'saved' && (
                <p className="text-[15px] text-plate-green">Backup saved. Keep it somewhere other than this phone, like iCloud Drive.</p>
              )}
              {exportState.state === 'error' && (
                <>
                  <p className="mb-3 text-[15px] text-plate-yellow">{exportState.message}</p>
                  <SmallButton onClick={() => void prepare()}>Try again</SmallButton>
                </>
              )}
            </div>
          </div>
        </Group>

        <Group title="Account">
          <div className="flex items-center justify-between gap-3 px-4 py-3.5">
            <span className="min-w-0 truncate text-muted">{auth.currentUser?.email}</span>
            <button
              type="button"
              onClick={() => (confirmSignOut ? void signOut(auth) : setConfirmSignOut(true))}
              onBlur={() => setConfirmSignOut(false)}
              className={`shrink-0 rounded-full px-4 py-2 text-[15px] ${confirmSignOut ? 'bg-plate-red font-semibold' : 'bg-iron-3'}`}
            >
              {confirmSignOut ? 'Tap again to sign out' : 'Sign out'}
            </button>
          </div>
        </Group>
      </div>
    </Sheet>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-[15px] text-muted">{title}</h3>
      <div className="overflow-hidden rounded-xl bg-iron-2">{children}</div>
    </section>
  )
}

function SmallButton({ children, onClick, primary = false }: { children: ReactNode; onClick: () => void; primary?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-5 py-2.5 text-[15px] font-semibold ${primary ? 'bg-chalk text-iron' : 'bg-iron-3'}`}
    >
      {children}
    </button>
  )
}

function Stepper({
  label,
  hint,
  value,
  onMinus,
  onPlus,
  divider = false,
}: {
  label: string
  hint: string
  value: string
  onMinus?: () => void
  onPlus?: () => void
  divider?: boolean
}) {
  const button = 'flex size-10 items-center justify-center rounded-full bg-iron-3 disabled:opacity-30'
  return (
    <div className={`flex items-center justify-between gap-3 px-4 py-3 ${divider ? 'border-t border-iron-3' : ''}`}>
      <div className="min-w-0">
        <p>{label}</p>
        <p className="text-[14px] text-muted">{hint}</p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <button type="button" onClick={onMinus} disabled={!onMinus} aria-label={`Less ${label.toLowerCase()}`} className={button}>
          <Minus size={18} />
        </button>
        <span className="min-w-[72px] text-center tabular-nums" aria-live="polite">
          {value}
        </span>
        <button type="button" onClick={onPlus} disabled={!onPlus} aria-label={`More ${label.toLowerCase()}`} className={button}>
          <Plus size={18} />
        </button>
      </div>
    </div>
  )
}
