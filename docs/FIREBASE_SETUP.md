# Connect your own Firebase project

This guide is for anyone using Roadmap Studio. Each user creates a separate Firebase project and connects it from **Settings → Connect Firebase**. There is no shared project in this repository.

## 1. Create a Firebase project and register a web app

1. Open <https://console.firebase.google.com/> and create a project.
2. In Project Overview, choose **Add app → Web**.
3. Register the app with any display name.
4. Copy the Firebase web configuration object shown by the console.
5. In Roadmap Studio, open **Settings & sync → Connect Firebase** and paste the entire object as JSON.
6. Select **Connect project**.

The configuration usually includes `apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId` and `appId`. Keep the JSON valid. It is okay for the web config to be visible in a client application; it is not a service-account secret.

## 2. Enable Firebase Authentication

1. In Firebase Console, open **Build → Authentication**.
2. Select **Get started**.
3. Open **Sign-in method**.
4. Enable **Email/Password**.
5. Save.
6. Open **Settings → Authorized domains** and ensure the domain you use is listed. For local testing, add `localhost` if it is not already present. For GitHub Pages, add the published hostname (for example `yourname.github.io`).

Return to Roadmap Studio. In the Firebase section, create an account or sign in. New accounts receive an email verification message. Verify your email if you plan to use optional email reminders.

## 3. Create Cloud Firestore

1. In Firebase Console, open **Build → Firestore Database**.
2. Choose **Create database**.
3. Select Production mode.
4. Choose a database region near you. The region cannot be changed after creation.
5. Finish setup.

## 4. Publish the security rules

1. Open the repository file `firestore.rules`.
2. Copy its complete contents.
3. In Firebase Console → Firestore Database → **Rules**, replace the editor contents with the copied rules.
4. Click **Publish**.

The rules require a signed-in Firebase user and only permit access when the requested user path matches `request.auth.uid`. Do not replace them with public test rules such as `allow read, write: if true`.

The app stores the workspace at:

```text
users/{uid}/workspace/main
```

Device push installation IDs (FIDs) are stored at:

```text
users/{uid}/deviceTokens/{fid}
```

## 5. Confirm cloud sync

1. In Roadmap Studio, sign in using the Firebase account you created.
2. Mark one task complete and wait for the storage status to show Firebase sync.
3. Open Roadmap Studio on another browser/device using the same Firebase project and account.
4. Sign in with the same account. Your saved workspace should load.

If both local and cloud progress already exist, the tracker asks whether to merge the local records into the cloud or load the cloud copy.

## 6. Optional hardening

- Enable Firebase App Check for your web app after reviewing the App Check documentation.
- Keep the Firestore rules owner-scoped.
- Review usage and billing quotas in the Firebase/Google Cloud console.
- Never share or commit a service-account JSON file.
- Export a JSON backup periodically.

## Official references

- Firebase web app setup: <https://firebase.google.com/docs/web/setup>
- Firebase Authentication for web: <https://firebase.google.com/docs/auth/web/start>
- Firestore Security Rules: <https://firebase.google.com/docs/firestore/security/get-started>
- Firebase App Check: <https://firebase.google.com/docs/app-check>
