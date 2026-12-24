# Ipon

## [🍂 Open Ipon on GitHub Pages](https://didinium129.github.io/Finance/)

No sign-in required. Bookmark this link and use the same browser and device for your ledger.

If you already use the [private version](https://ipon-pocket-6w4r.sana129129.chatgpt.site), select **Settings → Download backup** there. Then open GitHub Pages and select **Settings → Restore a backup**. The two sites keep separate records. Restoring replaces the destination ledger.

A personal peso tracker with an autumn journal dashboard. The sample ledger is fictional. Choose **Set up my balances** to begin with an empty transaction history.

## Run locally

Serve the root folder with `python3 -m http.server 8000 --bind 127.0.0.1` and open http://127.0.0.1:8000. No build step, dependencies or API keys are required. Use a stable URL and browser profile.

## Keeping records

Entries use local storage in the current browser. There is no automatic sync, bank integration, encryption or separate app password. Anyone using the same browser profile may see entries. Use **Settings → Download backup** before clearing site data or changing devices. Backups are plain JSON. Store them privately and never commit them to the repository. Restore replaces the active ledger.

- Quick entry accepts one transaction at a time. Try `120 lunch gcash`, `2500 allowance bpi`, `3000 scholarship bpi`, `transfer 300 BPI to Cash`, or `pay 500 Metrobank from GCash`. Review the suggested fields before saving. Parsing uses local rules.
- Wallets hold cash. Metrobank and SPayLater track debt. Enter purchases when made and record repayments separately. Record fees as expenses.
- Available funds deduct outstanding debt, planned expenses and savings allocations from wallet balances by default. Tap the card icon at the top right of the illustration or in the balance breakdown until it is crossed out to exclude the card from this calculation and the daily suggestion. The switch leaves SPayLater, outstanding balances, upcoming payments and recorded spending unchanged. Your choice is saved with your ledger. Credit repayments reduce both cash and debt. A transfer changes only the two wallets.
- The next payment amount and date are manual reminders. Update them after paying or editing a repayment. No automatic statement imports, interest calculations or notifications.
- Spending limits are optional. Week boundaries follow your chosen day and dates follow Philippine time.

## Phone controls

- Tap a wallet for a preselected payment method. Use the center **Add** button to choose a transaction type, amount and wallet.
- Tap the pencil next to Quick Entry for recent expenses you can repeat. Check the details before saving.
- Swipe the weekly chart sideways or use its buttons to change weeks. Tap a bar for a daily total, then **View day** for the entries. Tap the date in the header to browse a full month.
- Add an optional **Save by** date to a savings goal to see the weekly amount required, assuming a contribution today and every seven days through that date. No transfers happen automatically.
- Tap the balance for its calculation, the rabbit for savings goals or the eye to mask dashboard amounts.
- The phone layout respects the screen edges and supports reduced motion. The new version uses the same storage key and backup format as the original.

Run `node test.cjs` to check the ledger calculations and dashboard rendering.
