# Ipon

## [🍂 Open Ipon on GitHub Pages](https://didinium129.github.io/Finance/)

Use one device without signing in, or [connect your own devices](https://didinium129.github.io/Finance/#sync) with optional Supabase sync.

If you already use the [private version](https://ipon-pocket-6w4r.sana129129.chatgpt.site), select **Settings → Download backup** there. Then open GitHub Pages and select **Settings → Restore a backup**. The two sites keep separate records. Restoring replaces the destination ledger.

A personal peso tracker with an autumn journal dashboard. The sample ledger is fictional. Choose **Set up my balances** to begin with an empty transaction history.

## Connect an iPhone and a Mac

1. On the device with your current records, choose **Settings → Download backup**. Keep the file private.
2. Tap the cloud at the top or **Settings → Cloud sync**. Request an email with your Supabase team address. The default service [limits delivery to team members and two messages per hour](https://supabase.com/docs/guides/auth/auth-smtp).
3. Copy the original confirmation or login button link without visiting it. Hold the button on iPhone or right-click it on Mac. Paste the link only into Ipon, then choose **Sign in → Upload this device**. A numeric email code works if the project uses code templates.
4. On the second device, request a fresh email for the same address and repeat sign-in. Choose **Use cloud copy**. If you have distinct entries on both devices, download both backups first. Choose the copy to keep, then add any missing entries.

Changes save locally. Supabase Realtime tells other signed-in devices when your ledger is inserted or updated. Ipon requests only your user ID and revision in the event, then checks the cloud copy with the usual access and conflict rules. Open **Cloud sync** to see **Live sync on** once connected. If the connection drops, Ipon retries and checks about every eight seconds. It also checks on resume and periodically while connected. Finish any open edit to see incoming changes. A green dot means the last check succeeded. Offline changes wait in browser storage until the app is online and open again. An exclamation mark means sync needs attention. If both copies change independently, sync pauses for review. A manual replacement saves the displaced ledger on the deciding device under **Cloud sync → Download previous copy** until the next manual replacement. Restore affects connected devices. Keep separate backups.

## Database change

The migration in `supabase/migrations` enables Postgres Changes for the existing owner-protected `public.ipon_ledgers` table in Ipon. It assumes this ledger, its access policies and the `supabase_realtime` publication already exist. It leaves the ledger, permissions and sign-in configuration intact.

## Run locally

Serve the root folder with `python3 -m http.server 8000 --bind 127.0.0.1` and open http://127.0.0.1:8000. No build step or external scripts are required. Use a stable URL and browser profile. The publishable key in `sync.js` is for the hosted app. Forks should configure their own Supabase project before enabling sync. Never use a private key here.

## Keeping records

Entries use local storage in the current browser. Sync is opt-in. It uses one ledger per signed-in user with row-level security and conditional writes by revision. Sample entries stay local. The app has no bank connection or separate device lock. Records are not end-to-end encrypted. Local data remains after signing out. Anyone using the same browser profile and scripts on the same origin can access local storage. Use a trusted device and profile. Use **Settings → Download backup** before clearing site data or changing devices. Backups are plain JSON. Store them privately and never commit them to the repository. Restore replaces the active ledger.

- Quick entry accepts one transaction at a time. Try `120 lunch gcash`, `2500 allowance bpi`, `3000 scholarship bpi`, `transfer 300 BPI to Cash`, or `pay 500 Metrobank from GCash`. Review the suggested fields before saving. Parsing uses local rules.
- Wallets hold cash. Metrobank and SPayLater track debt. Enter purchases when made and record repayments separately. Record fees as expenses.
- Available funds deduct outstanding debt, planned expenses and savings allocations from wallet balances by default. Tap the card icon at the top right of the illustration or in the balance breakdown until it is crossed out to exclude the card from this calculation and the daily suggestion. The switch leaves SPayLater, outstanding balances, upcoming payments and recorded spending unchanged. Your choice is saved with your ledger. Credit repayments reduce both cash and debt. A transfer changes only the two wallets.
- The next payment amount and date are manual reminders. Update them after paying or editing a repayment. No automatic statement imports, interest calculations or notifications.
- Spending limits are optional. Week boundaries follow your chosen day and dates follow Philippine time.

## Phone controls

- Saving a new **Income → Weekly allowance** entry restarts the weekly counter immediately, even for a backdated entry. Quick entry works too, for example `3000 baon GCash`. The amount you receive goes into your wallet. Your configured weekly limit and regular reset day stay the same. Undo reverses both changes. Editing an existing entry, importing a backup or receiving other income does not trigger a new reset.
- **Include in weekly budget** starts checked on new expenses. Uncheck it to skip the overall weekly allowance. The purchase still updates the wallet or credit balance, spending chart, daily and category totals, and transaction history. Tap any expense in Activity to change this choice later.
- Tap **↻** next to the amount left under **This week**, or beside **Weekly** in the Planner. Confirm **Reset counter** to restart the current weekly allowance. Tap **Undo** right away to reverse it. The weekly limit and regular reset day stay the same. The chart, history, balances, daily and category totals still include earlier purchases. The daily suggestion uses the refreshed weekly amount.

- Tap a wallet for a preselected payment method. Use the center **Add** button to choose a transaction type, amount and wallet.
- Tap the pencil next to Quick Entry for recent expenses you can repeat. Check the details before saving.
- Swipe the weekly chart sideways or use its buttons to change weeks. Tap a bar for a daily total, then **View day** for the entries. Tap the date in the header to browse a full month.
- Add an optional **Save by** date to a savings goal to see the weekly amount required, assuming a contribution today and every seven days through that date. No transfers happen automatically.
- Tap the balance for its calculation, the rabbit for savings goals or the eye to mask dashboard amounts.
- The phone layout respects the screen edges and supports reduced motion. The new version uses the same storage key and backup format as the original.

Run `node test.cjs` to check the ledger calculations and dashboard rendering. Run `node sync.test.cjs` to simulate two devices against a fake API without sending email or accessing live data.
