# Manual configuration: Arkesel phone codes, Login screen and the preview build

Everything here is a step only you can do (accounts, keys, secrets). Code is already written: backend branch `feat/arkesel-otp` (ADR-049) and app branch `feat/email-auth` (ADR-026). Never paste a key into chat, a commit or a doc; keys go in Fly secrets or your local `.env` only.

## 1. Arkesel account

1. Sign in at https://sms.arkesel.com and top up the SMS balance (OTP texts are charged like normal SMS).
2. **API key:** open the API keys page and copy the **main SMS API v2 key**. Arkesel's OTP endpoints do not accept the "multiple API keys" (sub-keys). A sub-key gives HTTP 401 and sign-in fails with "We couldn't send the code".
3. **Sender ID:** register `Dyce` (11 characters at most, letters and numbers). Use the purpose text you were given for the "Sender ID purpose" field. Until Arkesel approves it, messages may be refused or sent from a default sender. If you register a different name, set `ARKESEL_SENDER_ID` to match exactly.
4. Nigerian numbers: ask Arkesel support which route and sender ID rules apply for +234 (DND numbers can need an approved ID or a special route). Test with one MTN, one Airtel and one Glo/9mobile number.

## 2. Test locally first (nothing deployed)

In `dyce-backend/apps/api/.env` (copy from `.env.example`; this file is git-ignored):

```
SMS_DRIVER=real
ARKESEL_API_KEY=<main SMS key>
ARKESEL_SENDER_ID=Dyce
```

Leave `OTP_TEST_CODE` **unset**, otherwise the app uses the local test code and Arkesel is never called. Start the API, request a code in the app for your own number, check the text arrives, then enter it. Expected behaviour:

| What you do                | What you should see                                            |
| -------------------------- | -------------------------------------------------------------- |
| Right code                 | Signed in                                                      |
| Wrong code                 | "That code isn't right. N tries left."                         |
| Ask again within 30 s      | "Please wait Ns before asking for another code."               |
| Wait past 10 minutes       | "That code expired. Get a new one."                            |
| Bad key / Arkesel down     | "We couldn't send the code" (send) or "couldn't check" (check) |

If you want me to test it, give me the key in the local `.env` file and I will run a live generate and verify (the key is never printed).

## 3. Production secrets (Fly)

```powershell
fly secrets set --app dyce-backend ARKESEL_API_KEY='<main SMS key>' ARKESEL_SENDER_ID='Dyce'
```

`fly secrets set` restarts the API. `SMS_DRIVER` must already be `real` in production. Termii and Twilio can stay configured: they still carry invite texts, and they are the fallback if Arkesel is not set.

## 4. Deploy the backend (needs your go-ahead)

The API change is on branch `feat/arkesel-otp` and is **not merged or deployed**. GitHub deploy jobs are skipped unless the repo variable `FLY_DEPLOY=true` is set, so deploy by hand after merging to `main`:

```powershell
git switch main; git pull
fly deploy --config apps/api/fly.toml --remote-only --ha=false --build-arg RELEASE=$(git rev-parse --short HEAD)
```

No database migration is needed for this change. Until this is deployed, the preview APK still receives codes from the old Termii/Twilio path.

## 5. App Review and test logins

`REVIEW_LOGINS` (a secret like `+2348012345678=482913`) and `OTP_TEST_CODE` still bypass Arkesel on purpose. Keep `OTP_TEST_CODE` unset in production (the API refuses to start otherwise).

## 6. Continue with Google (Firebase)

**The interactive version of this whole guide is `docs/manual-configuration.html`** (open it in a browser: tick steps, type your public IDs once, and the commands fill themselves in). The steps:

1. Create a Firebase project (https://console.firebase.google.com). Note the **Project ID**.
2. Build > Authentication > Sign-in method > **Google** > Enable. Copy the **Web client ID** from its "Web SDK configuration".
3. Project settings > Your apps > **Add Web app**; copy `apiKey`, `authDomain`, `appId`. No `google-services.json` is needed.
4. Project settings > **Add Android app**: package `games.dyce.app.preview` (preview), `games.dyce.app` (production) or `games.dyce.app.dev`, with the SHA-1 from `eas credentials --platform android`. One per package.
5. iPhone later: add the iOS app (bundle id `games.dyce.app`) and copy the iOS client ID from Google Cloud Console > Credentials.
6. Save the public IDs as EAS variables (all `EXPO_PUBLIC_*`, plaintext): `FIREBASE_PROJECT_ID`, `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_APP_ID`, `GOOGLE_WEB_CLIENT_ID`, `GOOGLE_IOS_CLIENT_ID` (each with the `EXPO_PUBLIC_` prefix). Missing ones make the button say it is not set up.
7. Backend: `fly secrets set --app dyce-backend FIREBASE_PROJECT_ID='<project id>'`, then merge and deploy `feat/google-firebase-signin` (it contains the Arkesel branch).
8. Build a new APK (a native module was added) and test: Google, sign out, Google again, then the same address by email code (same account).

How it works (ADR-050): the app shows Google's sheet, trades the result with Firebase for an ID token, and `POST /auth/google` checks that token against Google's public keys and your project id. The Google-verified email is the identity, so there is no migration. Deleting a person also means deleting them in Firebase > Authentication > Users.

**Continue with Apple** is still not built (its button says "isn't available yet"). Apple requires it next to Google before an iPhone release.

## 6a. google-services.json and the Gradle plugin (Android)

**Where the file goes:** the root of the app repo, next to `app.config.ts`: `Dyce/google-services.json`. It is git-ignored (so is `GoogleService-Info.plist`, `*.jks` and `*.keystore`), so on EAS give it as a **file variable**:

```powershell
eas env:create --environment preview --name GOOGLE_SERVICES_JSON --type file --value ./google-services.json --visibility sensitive
```

**You do not edit `build.gradle` by hand.** Firebase's console shows the Google services Gradle plugin steps (`com.google.gms.google-services` in the project and app Gradle files, plus the Firebase BoM). In Expo the `android/` folder is generated at build time, and `app.config.ts` does those steps for you: when `google-services.json` has an app for the build's package, Expo puts the file in the Android project and adds the plugin. Dyce's Google sign-in uses the Firebase JS SDK, so it needs no Firebase Android libraries (no BoM, and no Analytics on purpose, which keeps the privacy answers unchanged); add them only if a feature later needs a native Firebase product.

**The file must contain the package of the build.** The Gradle plugin fails the whole build otherwise, so `app.config.ts` ignores a file that lacks the package. Your current file has `games.dyce.app` only; the preview APK is `games.dyce.app.preview`. In Firebase: Project settings > Add app > Android > `games.dyce.app.preview` (and `.dev` if you use it), add the SHA-1 of that build, then download the file again. One file holds all the apps. The file also needs an **Android OAuth client** (package + SHA-1) for Google sign-in to work on Android: adding the SHA-1 creates it. Without it Google's sheet fails with "developer error".

Do not use `GoogleService-Info.plist` from another project: the one found in Downloads is for `com.unswayedapp`, not Dyce.

## 7. Replace the Login mascot (optional)

`amaka_12_win.png` was not in the sticker zip, so the Login screen uses `amaka_12_dance`. To change it, drop the image into `assets/` and update `loginMascot` in `src/assets.ts`.

## 8. Preview APK

```powershell
cd C:\Users\KemdiIfeanyi\Dyce
npx eas-cli build --platform android --profile preview --non-interactive
```

The `preview` profile talks to `https://dyce-backend.fly.dev` and `wss://dyce-game-server.fly.dev` (production). Install the APK from the link EAS prints and open it on the phone. Sign in with email, or with a phone number once section 3 and 4 are done.
