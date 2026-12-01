import { Check, Copy } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import rules from '../../../firestore.rules?raw'
import { useAppData } from '../../app/AppData'
import {
  SHORTCUT_NAME,
  signInUrl,
  STEP_SYNC_EMAIL,
  STEPS_BODY_TEMPLATE,
  stepsUrlPrefix,
  shortcutRunUrl,
} from '../../logic/steps'
import { app } from '../../lib/firebase'
import { Sheet } from '../../ui/Sheet'

/** Copies a value to the clipboard, with a tick once copied. */
function CopyField({ label, value, multiline = false }: { label: string; value: string; multiline?: boolean }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      setCopied(false)
    }
  }
  return (
    <div className="mt-2 rounded-lg bg-iron px-3 py-2.5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[13px] text-muted">{label}</span>
        <button
          type="button"
          onClick={() => void copy()}
          className="flex items-center gap-1.5 rounded-full bg-iron-3 px-3 py-1.5 text-[13px] font-semibold"
        >
          {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <p className={`mt-1.5 font-mono text-[12px] break-all ${multiline ? 'max-h-24 overflow-y-auto whitespace-pre-wrap' : 'line-clamp-2'}`}>
        {value}
      </p>
    </div>
  )
}

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <li className="rounded-xl bg-iron-2 px-4 py-3.5">
      <h3 className="flex items-baseline gap-2.5 font-semibold">
        <span className="numeral text-[20px] text-muted">{n}</span>
        {title}
      </h3>
      <div className="mt-1.5 text-[15px] text-chalk/90">{children}</div>
    </li>
  )
}

const code = 'rounded bg-iron px-1.5 py-0.5 font-mono text-[13px]'

/**
 * How to connect the iPhone Health app's step count. One-time setup on the
 * phone; every value to type is here with a copy button.
 */
export function StepSyncSheet({ onClose }: { onClose: () => void }) {
  const { uid } = useAppData()
  const apiKey = app.options.apiKey ?? ''
  const projectId = app.options.projectId ?? ''

  return (
    <Sheet title="Step sync" onClose={onClose}>
      <p className="pt-1 text-[15px] text-muted">
        Your iPhone already counts steps in the Health app. Web apps can’t read Health, so a shortcut reads your steps
        and sends them here. Set it up once, in about 5 minutes.
      </p>

      <ol className="mt-5 flex flex-col gap-3">
        <Step n={1} title="Create the step-sync account">
          In the Firebase console: Authentication → Users → Add user. Use this email and pick any password. This account
          can only send step counts, never read your data.
          <CopyField label="Email" value={STEP_SYNC_EMAIL} />
        </Step>

        <Step n={2} title="Publish the updated rules">
          Firestore Database → Rules: replace everything with this, then Publish.
          <CopyField label="Rules" value={rules} multiline />
        </Step>

        <Step n={3} title="Build the shortcut">
          In the Shortcuts app, make a new shortcut called <span className={code}>{SHORTCUT_NAME}</span> (exactly) with
          these actions in order:
          <ol className="mt-2 flex list-decimal flex-col gap-2 pl-5 text-[15px]">
            <li>
              <b>Find Health Samples</b>: type Steps, filter Start Date is Today, Group by Day.
            </li>
            <li>
              <b>Calculate Statistics</b>: Sum of the Health Samples.
            </li>
            <li>
              <b>Round Number</b> to Ones.
            </li>
            <li>
              <b>If</b> Rounded Number is greater than 0. Put every action below inside the If, so a run that can’t read
              Health never overwrites your count with 0.
            </li>
            <li>
              <b>Get Contents of URL</b>, method POST, Request Body JSON with: <span className={code}>email</span> (the
              email above), <span className={code}>password</span> (yours from step 1),{' '}
              <span className={code}>returnSecureToken</span> (Boolean, true).
              <CopyField label="URL" value={signInUrl(apiKey)} />
            </li>
            <li>
              <b>Get Dictionary Value</b>: key <span className={code}>idToken</span> from Contents of URL.
            </li>
            <li>
              <b>Text</b>: paste this, then replace <span className={code}>[Steps]</span> with Rounded Number, and{' '}
              <span className={code}>[Date]</span> and <span className={code}>[Time]</span> with Current Date (tap it,
              Date Format Custom: <span className={code}>yyyy-MM-dd</span> and <span className={code}>HH:mm</span>).
              <CopyField label="Text" value={STEPS_BODY_TEMPLATE} />
            </li>
            <li>
              <b>Get Contents of URL</b>: paste the URL below and add Current Date (format{' '}
              <span className={code}>yyyy-MM-dd</span>) at the end. Method PATCH. Headers:{' '}
              <span className={code}>Authorization</span> = <span className={code}>Bearer </span> followed by Dictionary
              Value, and <span className={code}>Content-Type</span> = <span className={code}>application/json</span>.
              Request Body: File, the Text.
              <CopyField label="URL" value={stepsUrlPrefix(projectId, uid)} />
            </li>
          </ol>
        </Step>

        <Step n={4} title="Run it once">
          Allow access to Health when asked. Then open the Train tab: your steps should be there.
          <a
            href={shortcutRunUrl()}
            className="mt-3 inline-block rounded-full bg-chalk px-5 py-2.5 text-[15px] font-semibold text-iron"
          >
            Run {SHORTCUT_NAME}
          </a>
        </Step>

        <Step n={5} title="Make it automatic">
          Shortcuts → Automation → New → Time of Day, for example 13:00. Choose Run Immediately, then Run Shortcut →{' '}
          {SHORTCUT_NAME}. Repeat for 18:00 and 22:00. If the phone is locked at that moment, iPhone may block Health
          and that run does nothing; Sync now on the Train tab always works.
        </Step>
      </ol>

      <p className="mt-5 text-[14px] text-muted">
        If you also wear an Apple Watch, compare the number with the Health app once. If it’s higher, check that Group by
        Day is set in the first action.
      </p>
    </Sheet>
  )
}
