# Ganap for Anki Desktop

Use a current Qt6 desktop version of Anki. Open **Compre → Progress → Anki** while signed in to Ganap. Install the add-on via **Tools → Add-ons → Install from file**, restart Anki, then create a pairing code in Ganap. Paste it into **Tools → Ganap • Anki**. Check each deck or subdeck that contains cards and click **Save & sync now**. A parent checkbox does not automatically include subdecks.

## What gets counted

- On the Mac, press **Check choice** on an Autumn card, then show the answer and give an Anki rating. The companion observes the locked choice in the reviewer and links its correctness to the saved review. It never changes the card template or scheduling.
- The first attempt on each card each Manila calendar day goes into either checked MCQs or self-ratings. Only supported fronts with rounds-front, .check, .key and data-key buttons provide checked choices. History from before installation, incompatible templates and phone reviews use ratings. Again means missed. Hard, Good and Easy mean recalled.
- Later attempts count as retries. A card missed at least twice in a day counts once as a repeated miss. Time, daily goals, spaced reviews and Pomodoro stay separate.
- The first level of the deck name becomes the subject. The Topic field, when present, supplies the topic. Otherwise the last deck level is used. History follows current deck membership.
- Sync your iPhone to AnkiWeb, then sync the Mac. Leave desktop Anki open. Changes are normally sent on a 30-second cycle. The visible Progress tab checks every 30 seconds. Use **Save & sync now** and **Refresh** for an immediate check. Undo or deck edits reconcile at the next rebuild, at most five minutes while open.

## Privacy and troubleshooting

Only select non-sensitive decks. The add-on sends a rolling 90-day summary of labels and counts to the configured Supabase project. Each upload replaces the previous snapshot. No card IDs, prompts, explanations, selected letters or answers are uploaded. The last snapshot remains until replaced or removed. Local card and review IDs, checked results and a private upload code are held under user_files per Mac profile. Keep this folder private. Only pair one desktop profile per Ganap account.

**Manage → Replace pairing code** revokes the previous code. **Disconnect and erase Anki summary** revokes uploads and removes the server copy. Stop syncing on the Mac to clear its saved code and deck selection. Local checked outcomes remain on the Mac. If a sync fails, reopen Tools → Ganap for status. The snapshot limit is 10,000 day/subject/topic groups and approximately 2 MB. Choose fewer decks for larger collections.

## Development

Run `python3 test_anki.py` and `node sync.test.cjs` from the project root. Build with `cd anki_addon && zip -X ../Ganap.ankiaddon manifest.json __init__.py summary.py choice.js`. Never include the local user_files directory.
