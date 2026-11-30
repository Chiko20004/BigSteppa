# BigSteppa

Personal gym, sport and calorie tracker. iPhone PWA, local-first with Firebase sync.

## What's in here

```
src/
  model/types.ts             The data model. Everything stored in Firestore is typed here.
  data/builtInExercises.ts   Base exercise list, copied into your account on first login.
  logic/                     Pure logic, fully tested, no Firebase:
    dates.ts                 Local calendar days (DST-safe)
    progression.ts           Best set, estimated 1RM, volume, two-date comparison
    nutrition.ts             Portion macros, daily totals, food timeline
  lib/                       Firebase layer:
    firebase.ts              App, auth, offline cache
    refs.ts                  Every Firestore path, typed
    setup.ts                 First-login setup and exercise seeding
    exercises.ts             Add / archive exercises
    workouts.ts              Save workouts, query sessions by exercise
    foodLog.ts               Add / remove food entries
    sync.ts                  Write helper (never wait on the network)
firestore.rules              Only you can read or write your data
firestore.indexes.json       Index for "every session with exercise X"
```

## Firestore layout

```
users/{uid}                  settings: goals, tracked exercises
users/{uid}/exercises/{id}   built-in + custom exercises (archived, never deleted)
users/{uid}/workouts/{id}    gym sessions (exercises → sets with kg, reps, warmup) or sport sessions
users/{uid}/foods/{id}       your food library (per 100 g)
users/{uid}/days/{date}      everything eaten that day, keyed by entry id
```

## One-time Firebase setup

1. **Firestore:** Databases & Storage → Firestore → Create database. Standard edition, database ID `(default)`, location `europe-west9` (Paris, can't be changed later), production mode.
2. **Login:** Security → Authentication → Get started → Sign-in method → enable **Email/Password** (not "Email link"). Then Users → Add user with your email and a password. No sign-up screen exists in the app on purpose.
3. **Lock it to you:** copy your **User UID** from that Users list into `firestore.rules`, replacing `YOUR_UID`.
4. **Web config:** Project Overview → Add app → Web (`</>`), no Firebase Hosting. Copy `.env.example` to `.env.local` and fill in the four values from `firebaseConfig`.
5. **Publish the rules:** paste `firestore.rules` into Firestore → Rules → Publish. (Or with the CLI: `npx firebase-tools deploy --only firestore --project <your-project-id>`, which also creates the index.)

## Hosting (Cloudflare Workers)

The app is served as static files by a Worker named `bigsteppa` (see `wrangler.jsonc`).
Every push to `main` rebuilds and redeploys it.

- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`
- Build variables (Settings → Build → Build variables and secrets): the four `VITE_FIREBASE_*` values from `.env.local`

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
