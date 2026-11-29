# Browser notifications, background push and optional email

There are three separate reminder mechanisms. You can use none, one or more of them.

## Browser notifications (while the site is open)

1. Run the tracker on `http://localhost` or an HTTPS deployment.
2. Open **Settings & sync → Browser notifications**.
3. Choose a reminder time.
4. Select **Enable browser notifications** and allow permission in the browser.

The app checks the selected local time while the page is open. Use **Disable browser reminders** in Settings to stop this local reminder mode. Browser/OS notification settings can still suppress notifications. This mode does not guarantee delivery while the browser/site is closed.

## Background push notifications (when the site is closed)

Background push uses Firebase Cloud Messaging (FCM), the included `sw.js`, a VAPID public key and the scheduled `sendRoadmapPushReminders` Cloud Function. The web app registers an FCM Firebase Installation ID (FID) and stores that FID under the signed-in user's own `deviceTokens` collection; the function targets FIDs through the Firebase Admin SDK.

1. Complete the Firebase setup in `FIREBASE_SETUP.md`.
2. In Firebase Console → Project Settings → Cloud Messaging, open the Web Push certificates section and generate a VAPID key pair.
3. Copy the **public key** only. In Roadmap Studio, open Settings, paste it into the VAPID field, then select **Enable push on this device**.
4. Install Firebase CLI if needed: `npm install -g firebase-tools`.
5. From the repository root, sign in: `firebase login`.
6. Select your Firebase project: `firebase use --add`.
7. Create `functions/.env.<YOUR_FIREBASE_PROJECT_ID>` with your deployed site URL:

   ```dotenv
   APP_URL="https://your-github-name.github.io/your-repository/"
   ```

8. Deploy only the push scheduler: `firebase deploy --only functions:sendRoadmapPushReminders`.
9. Verify the deployment and scheduled executions in Google Cloud/Firebase logs.

The function sends data-only FCM messages. The service worker displays the notification and opens the tracker when clicked. Use **Disable push on this device** in Settings to unregister the FID and remove its device record.

## Optional daily email reminders

Email reminders require a verified Firebase Authentication email and a server-side email provider. This repository's example uses Resend's HTTP API. It never asks for Gmail access.

1. Create a Resend account and verify a sender domain/address according to Resend's current instructions.
2. In Firebase Console/Google Cloud, ensure billing and Cloud Functions/Cloud Scheduler are enabled. Scheduled functions can require the Blaze plan and may incur charges.
3. From the repository root, set the API secret:

   ```bash
   firebase functions:secrets:set RESEND_API_KEY
   ```

   Paste the Resend API key when prompted. Never put it in `app.js`, `index.html`, GitHub or a public issue.

4. Create `functions/.env.<YOUR_FIREBASE_PROJECT_ID>` (replace the placeholder with your actual project ID) with:

   ```dotenv
   EMAIL_FROM="Roadmap Studio <reminders@your-verified-domain.example>"
   APP_URL="https://your-github-name.github.io/your-repository/"
   ```

   Use a sender address verified by your Resend account and your actual deployed app URL.

5. Deploy the email scheduler:

   ```bash
   firebase deploy --only functions:sendRoadmapEmailReminders
   ```

6. In Roadmap Studio, connect Firebase, sign in and verify the account email address.
7. In Settings → Daily email reminders, enable the opt-in and save the preference.
8. To stop email reminders, turn the setting off and save again.

The scheduler checks the user's chosen local reminder time, verifies the Firebase Auth email with the Admin SDK, and sends at most one email per user-local calendar day. Check Cloud Function logs if a reminder does not arrive.

## Costs and limitations

- Notification permission is controlled by the user and the browser/operating system.
- Push delivery requires a valid VAPID key, an FCM-enabled Firebase project and deployed server-side function.
- Scheduled functions rely on Cloud Scheduler and may require a billing-enabled Firebase plan.
- Resend may have its own sending limits, domain-verification requirements and pricing. Review current vendor terms before enabling email.
- The functions are optional. The tracker, task checklist and local date-wise logs work without deploying them.
