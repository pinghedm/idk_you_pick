# YouPick

For when nobody can decide where to eat. Keep a shared list of places, score them, log visits, and find somewhere everyone who's around tonight will like.

- **Places:** list and map of every place, with your own rating, interest, tags and notes, plus a shared visit log
- **Tonight:** pick who's around and see places ranked by the average score of the people who scored them. Anyone's hard no rules a place out.

Built with React, TypeScript, Vite, Ant Design, Firebase (auth and Firestore) and Google Maps.

## Setup

You need Node 24.11+ (or 22.22+), the [Firebase CLI](https://firebase.google.com/docs/cli) and Java for the emulators.

The app lives in `YouPick/`, and all commands run from there:

```sh
cd YouPick
npm install
```

Create `YouPick/.env.local` (not committed):

```sh
VITE_MAPS_API_KEY=...
VITE_FIREBASE_API_KEY=...

# use the local emulators
VITE_FIREBASE_AUTH_DOMAIN="http://localhost:9099"
VITE_FIRESTORE_URL="http://localhost:8080"
```

The Maps key needs the Maps JavaScript API and the Places API. Production builds ignore the emulator settings, because `.env.production` blanks them out.

## Running locally

In two terminals:

```sh
npm run firebase   # emulators, with a UI at localhost:4000
npm run dev        # app at localhost:3000
```

There's no signup page, so add an email/password user in the emulator UI's Authentication tab, log in, then set a name under Profile.

Emulator data is lost on exit. To keep it:

```sh
npm run firebase -- --import=./emulator-data --export-on-exit
```

## Other commands

```sh
npm run lint     # oxlint
npm run build    # typecheck and build to dist/
npm run deploy   # build, then rsync to the server
```

`deploy` needs a `do-box` host in your SSH config. The site is served from `/youpick/`, so the web server should send unknown paths under it to `/youpick/index.html`.

If you change `firestore.rules`, deploy that separately with `firebase deploy --only firestore:rules`.
