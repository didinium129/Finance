# Ipon

## [🍂 Open Ipon](https://ipon-pocket-6w4r.sana129129.chatgpt.site)

Sign in with the owner’s ChatGPT account. Use the same browser and device to see your saved entries.

A personal peso tracker with an autumn journal dashboard. The sample ledger is fictional. Choose **Set up my balances** to begin with an empty transaction history.

## Run locally

Serve the root folder with `python3 -m http.server 8000 --bind 127.0.0.1` and open http://127.0.0.1:8000. No build step, dependencies or API keys are required. Use a stable URL and browser profile.

## Keeping records

Entries use local storage in the current browser. There is no automatic sync, bank integration, encryption or separate app password. Anyone using the same browser profile may see entries. Use **Settings → Download backup** before clearing site data or changing devices. Backups are plain JSON. Store them privately and never commit them to the repository. Restore replaces the active ledger.

- Quick entry accepts one transaction at a time. Try `120 lunch gcash`, `2500 allowance bpi`, `3000 scholarship bpi`, `transfer 300 BPI to Cash`, or `pay 500 Metrobank from GCash`. Review the suggested fields before saving. Parsing uses local rules.
- Wallets hold cash. Metrobank and SPayLater track debt. Enter purchases when made and record repayments separately. Record fees as expenses.
- Available funds deduct outstanding debt, planned expenses and savings allocations from wallet balances. Credit repayments reduce both cash and debt. A transfer changes only the two wallets.
- The next payment amount and date are manual reminders. Update them after paying or editing a repayment. No automatic statement imports, interest calculations or notifications.
- Spending limits are optional. Week boundaries follow your chosen day and dates follow Philippine time.
