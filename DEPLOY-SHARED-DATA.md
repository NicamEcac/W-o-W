# Going live with shared tournament data

Do these steps **in this order**. The new website needs the new backend: if the website goes
live first, admin login stops working until the backend is updated.

## 1. Update the Google Apps Script (backend)

1. Open the tournament spreadsheet as **infinitylanka.lk@gmail.com** → **Extensions → Apps Script**.
2. Click **Code.gs**, select all, delete, and paste the full contents of
   `scripts/apps-script/Code.gs` from this folder. Save (Cmd+S).
3. Click **+** next to "Files" → **Script**, name it `Sync` (it becomes `Sync.gs`), and paste the
   full contents of `scripts/apps-script/Sync.gs`. Save.

## 2. Set the admin passwords

1. In `Sync.gs`, find `setupAdminAccounts`. Type a new password (10+ characters) between the
   quotes `password: ''` for each admin who needs access. Remove any account you don't use.
2. In the toolbar, choose **setupAdminAccounts** from the function dropdown and click **Run**.
   Approve the permission prompt if Google asks.
3. Check the **Execution log**: each account should say "password set".
4. Delete the passwords from the function again (back to `password: ''`) and save.
   They are stored hashed in Project Settings → Script Properties, not in the code.

The old passwords (`SuperAdmin2026!` etc.) no longer work.

## 3. Copy existing registrations into the shared data

Choose **importRegistrationsFromSheet** in the function dropdown and click **Run**.
The log says how many teams were imported. Running it again is safe.

## 4. Publish the backend (keeps the same URL)

**Deploy → Manage deployments** → click the pencil (Edit) on the existing Web app →
**Version: New version** → **Deploy**. Do not create a *new* deployment, because that changes the URL.

## 5. Update the website on Vercel

1. Upload the changed files from this folder to the GitHub repo that Vercel builds from.
2. In Vercel → Project → **Settings → Environment Variables**, make sure
   `VITE_GOOGLE_APPS_SCRIPT_URL` is set to the Web app URL.
3. Redeploy.

## 6. Check it

- Log in to the Admin Portal with an email + the new password.
- Approve or edit something, then open the site on your phone (or a private window). The change
  appears within about 30 seconds.

## How it works

- Shared data is stored in `wow_shared_state.json` in the root Drive folder. Don't delete or edit it.
- Visitors load it when the page opens and check for updates every 30 seconds. Captain emails,
  phone numbers and audit logs are only sent to logged-in admins.
- Admin changes are saved automatically within about 2 seconds. If two admins change the same
  thing at the same moment, the second one gets a message and the latest data is loaded.
- Referees (MATCH_ADMIN) can change matches, standings and brackets, but not registrations,
  settings or the homepage.
- New registrations show up in the Admin Portal automatically.
- Demo teams are never published.
- Admin logins last 6 hours.

---

# Update 2.3.0 — email security, new email design, knockout emails

**Do the website first, then the backend.** The new backend only sends emails for logged-in
admins, and only the new website sends the admin login with each email. If the backend goes
first, emails from the old website stop until the website is updated.

## A. Website (Vercel)

1. Upload the changed files to GitHub (at least: `lib/email/`, `lib/admin/adminStore.ts`,
   `components/admin/AdminEmailOutboxView.tsx`, `components/admin/AdminMailboxView.tsx`).
2. Optional: in Vercel → Settings → Environment Variables add `VITE_PUBLIC_SITE_URL` =
   your website address (e.g. `https://your-site.vercel.app`). Without it, email buttons use
   the address the admin is using at the time.
3. Redeploy.

## B. Backend (Apps Script)

1. Replace **Code.gs** with the new `scripts/apps-script/Code.gs`.
2. Add two new script files (**+** → Script) and paste their contents:
   - `Emails` → `scripts/apps-script/Emails.gs`
   - `EmailAssets` → `scripts/apps-script/EmailAssets.gs` (long file — it holds the email logos)
3. **Project Settings → Script Properties → Add property**: `SITE_URL` = your website address.
   (Used for the buttons in the registration emails the backend sends itself.)
4. Deploy → Manage deployments → pencil → **New version** → Deploy.
5. Check: the live backend should report version **2.3.0**.

## What changed

- Sending email, approving/rejecting and updating teams through the backend now requires an
  admin login. Registering a team and reading public data stay open.
- The `?action=init` web address is disabled (run `initializeDatabaseSchema` from the editor).
- Everything a visitor types (team name, captain name, …) is escaped before it goes into an email.
- All emails use the new Whispers of War design, with the logos attached inside the email.
- Publishing a knockout match emails both captains. Setting a knockout's date no longer
  publishes it silently.
- Grand Final winners get a "Champions" email; runners-up get their own email.
