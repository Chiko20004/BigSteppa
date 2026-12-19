# BigSteppa

Personal gym, sport and calorie tracker. iPhone PWA, local-first with Firebase sync.

## What's in here

```
src/
  model/types.ts             The data model. Everything stored in Firestore is typed here.
  data/builtInExercises.ts   Base exercise list, copied into your account on first login.
  data/exerciseMuscles.ts    Which muscles each exercise works (main and helpers)
  data/bodyMap.ts            Body figure outlines (generated; MIT, react-native-body-highlighter)
  logic/                     Pure logic, fully tested, no Firebase:
    dates.ts                 Local calendar days (DST-safe)
    progression.ts           Best set, estimated 1RM, volume, two-date comparison
    nutrition.ts             Portion macros, daily totals, food timeline
    goals.ts, goalsForm.ts   Calorie/protein calculator, manual overrides, form validation
    home.ts                  Session names, week strip, lift change vs last time
    workoutEditor.ts         Set rows, last-time hints, sport form
    restTimer.ts             Rest countdown
    food.ts                  Open Food Facts parsing, portions, food library search, food forms
    progress.ts              Chart metrics, PRs, exercises used, bodyweight 7-day average
    prs.ts, streaks.ts       Live records while you lift, weekly training and protein streaks
    backup.ts                The backup file format
    muscles.ts               Muscle figures: highlights, best side, thumbnail close-ups
    steps.ts                 Step counts and the step-sync link
    music.ts                 Volume numbers, cover kinds, set suggestions, plaques, rotation
    covers.ts                Album covers drawn as SVG for each session
  lib/                       Firebase layer (paths, reads, writes), haptics, story image
  hooks/                     Live Firestore data, today's date, count-up numbers
  app/                       Shared app data, the session library, workout launcher, tab bar, mini player
  screens/                   Home, goals, Train (Now playing, album pages), Food, Progress (plaques), Settings
  ui/                        Covers, records, sheets, form fields, music pieces, number formatting
  index.css                  The look: edit the @theme block to re-skin the app
worker/                      The server: serves the app, plus /api/steps for the Shortcut
firestore.rules              Only you can read or write your data
firestore.indexes.json       Index for "every session with exercise X"
```

## The look: music edition

Sessions are releases. Onair red and black, record-sleeve cream, gold and
platinum for plaques; Grenze Gotisch for titles, Archivo for everything else.

- Home: today's sleeve with a record sliding out, calories as the song's
  progress bar, protein as the volume, a big Play button to start a workout,
  the week as a tracklist, tracked lifts as a chart.
- A workout in progress is a Now playing screen: one exercise at a time, a
  record button logs the set (the suggestion if you type nothing), rest runs on
  the spinning record, Up next is the queue. A mini player stays above the tabs.
- Finishing releases the session: an album page with a generated cover, a
  "new single" sticker for records, liner notes and a story image to share.
- Plaques for milestones are worked out from your sessions, nothing extra is stored.

## Firestore layout

```
users/{uid}                  settings: goals, tracked exercises
users/{uid}/exercises/{id}   built-in + custom exercises (archived, never deleted)
users/{uid}/workouts/{id}    gym sessions (exercises → sets with kg, reps, warmup) or sport sessions
users/{uid}/foods/{id}       your food library (per 100 g)
users/{uid}/days/{date}      everything eaten that day, keyed by entry id
users/{uid}/weighIns/{date}  one weigh-in per day
users/{uid}/steps/{date}     a day's steps, written by step sync (the step-sync account)
```

## One-time Firebase setup

1. **Firestore:** Databases & Storage → Firestore → Create database. Standard edition, database ID `(default)`, location `europe-west9` (Paris, can't be changed later), production mode.
2. **Login:** Security → Authentication → Get started → Sign-in method → enable **Email/Password** (not "Email link"). Then Users → Add user with your email and a password. No sign-up screen exists in the app on purpose.
3. **Lock it to you:** copy your **User UID** from that Users list into `firestore.rules`, replacing `YOUR_UID`.
4. **Web config:** Project Overview → Add app → Web (`</>`), no Firebase Hosting. Copy `.env.example` to `.env.local` and fill in the four values from `firebaseConfig`.
5. **Publish the rules:** paste `firestore.rules` into Firestore → Rules → Publish.
6. **Create the index:** Firestore → Indexes → Composite → Create index. Collection ID `workouts`; fields `exerciseIds` (Arrays / array-contains) and `date` (Descending); query scope Collection.

(Or steps 5 and 6 with the CLI: `npx firebase-tools deploy --only firestore --project <your-project-id>`.)

## Hosting (Cloudflare Workers)

The app is served by a Worker named `bigsteppa` (see `wrangler.jsonc`): static
files, plus one route, `/api/steps`, in `worker/index.ts`. Every push to `main`
rebuilds and redeploys it.

- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`
- Build variables (Settings → Build → Build variables and secrets): the four `VITE_FIREBASE_*` values from `.env.local`

## Open Food Facts

Called straight from the phone (no server). Their limits are 15 product lookups and
10 searches per minute per device, so search only runs on demand, never as you type.
Every food you log is saved to your library (`users/{uid}/foods`), so it's instant
and offline next time. Barcode decoding runs on the phone (zxing-wasm, bundled).

## Steps

Web apps can't read the Health app, so a 3-action Apple Shortcut reads today's
steps and opens `/api/steps?…&steps=<sum>` (the link comes from Settings → Step
sync). The Worker signs in as `steps@bigsteppa.app`, which `firestore.rules` only
allows to write step documents, and saves the count to `users/{uid}/steps/{date}`
with a Firestore `maximum` transform, so a sync never lowers a saved count. The
date comes from the phone's time zone as Cloudflare sees it. The link carries
that account's password, which BigSteppa never stores.

## Scripts

```
npm install
npm run dev        local dev server
npm test           run the tests
npm run build      typecheck + production build
```

## Rules the code follows

- Calendar days are local `YYYY-MM-DD` strings, never UTC, so a late workout stays on the right day.
- Warmup sets are stored but excluded from comparisons, PRs and volume.
- Logged food copies its macros at log time; editing a food later never rewrites past days.
- Writes are never awaited in the UI: Firestore only confirms them once online, but the local cache updates instantly.
- Missing values are `null`, never `undefined`.
