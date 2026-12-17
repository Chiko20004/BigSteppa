import { Check, Copy } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import rules from '../../../firestore.rules?raw'
import { useAppData } from '../../app/AppData'
import { SHORTCUT_NAME, shortcutRunUrl, STEP_SYNC_EMAIL, stepSyncLink } from '../../logic/steps'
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
    <div className="mt-2 rounded-2xl bg-iron px-3 py-2.5">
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
    <li className="rounded-3xl bg-iron-2 px-4 py-3.5">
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
 * How to connect the iPhone Health app's step count. The shortcut only reads
 * the steps and opens one link; BigSteppa's server does the rest.
 */
export function StepSyncSheet({ onClose }: { onClose: () => void }) {
  const { uid } = useAppData()
  const [password, setPassword] = useState('')
  const link =
    password === ''
      ? null
      : stepSyncLink(window.location.origin, {
          project: app.options.projectId ?? '',
          uid,
          apiKey: app.options.apiKey ?? '',
          password,
        })

  return (
    <Sheet title="Step sync" onClose={onClose}>
      <p className="pt-1 text-[15px] text-muted">
        Your iPhone already counts steps in the Health app. Web apps can’t read Health, so a shortcut reads your steps
        and sends them here. It’s 3 actions.
      </p>

      <ol className="mt-5 flex flex-col gap-3">
        <Step n={1} title="Create the step-sync account">
          Skip this if you’ve done it. In the Firebase console: Authentication → Users → Add user, with this email and
          any password. This account can only send step counts, never read your data.
          <CopyField label="Email" value={STEP_SYNC_EMAIL} />
        </Step>

        <Step n={2} title="Publish the rules">
          Firestore Database → Rules: replace everything with this, then Publish. Do it again even if you did it before:
          they changed.
          <CopyField label="Rules" value={rules} multiline />
        </Step>

        <Step n={3} title="Get your link">
          Type the step-sync account’s password. It goes into the link only and isn’t saved anywhere in BigSteppa.
          <input
            type="text"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Step-sync password"
            aria-label="Step-sync password"
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className="mt-2 w-full h-[54px] rounded-2xl bg-iron px-4 text-[17px] outline-none placeholder:text-muted/60"
          />
          {link && <CopyField label="Your link" value={link} />}
        </Step>

        <Step n={4} title="Build the shortcut">
          In the Shortcuts app, make a shortcut called <span className={code}>{SHORTCUT_NAME}</span> (exactly) with
          these 3 actions:
          <ol className="mt-2 flex list-decimal flex-col gap-2 pl-5 text-[15px]">
            <li>
              <b>Find Health Samples</b>: Steps, Start Date is Today, Group by Day.
            </li>
            <li>
              <b>Calculate Statistics</b>: Sum of the Health Samples.
            </li>
            <li>
              <b>Get Contents of URL</b>: paste your link, then tap right after <span className={code}>steps=</span>{' '}
              at the very end and insert <span className={code}>Sum</span> from the bar above the keyboard. Leave the
              method on GET.
            </li>
          </ol>
          <p className="mt-2 text-[14px] text-muted">
            Already started the long version? Keep the first two actions and delete everything after them.
          </p>
        </Step>

        <Step n={5} title="Run it once">
          Tap play in the shortcut and allow Health. The result at the bottom should say “Saved … steps”. If it says
          something else, it tells you what to fix.
          <a
            href={shortcutRunUrl()}
            className="mt-3 inline-block rounded-full bg-chalk px-5 py-2.5 text-[15px] font-semibold text-iron"
          >
            Run {SHORTCUT_NAME}
          </a>
        </Step>

        <Step n={6} title="Make it automatic">
          Shortcuts → Automation → New → Time of Day, for example 13:00. Choose Run Immediately, then Run Shortcut →{' '}
          {SHORTCUT_NAME}. Repeat for 18:00 and 22:00. A sync never lowers a count already saved, and if the phone is
          locked at that moment iPhone may block Health; Sync now on the Train tab always works.
        </Step>
      </ol>
    </Sheet>
  )
}
