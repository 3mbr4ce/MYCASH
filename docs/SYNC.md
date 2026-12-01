# MYCASH LAN sync and data model (v0.0.3)

Devices sync directly over the local network. No server, no internet, no account.
Both apps must be open (Android: app in foreground; Windows: window open).

## Pairing
1. Device A: Sync → "Pair device". It shows a QR code and the same text, e.g.
   `MYCASH1;192.168.1.20,10.0.0.5;47870;<pairing id>;<secret>`.
2. Device B scans the QR (Android camera) or pastes the text ("Enter pairing text").
   B connects to A (TCP 47870) and sends `hello`.
3. A shows a 6-digit confirmation code. The user types it on B.
   B sends `pair` encrypted with a key derived from the secret and the code.
   3 wrong codes cancel the session; a session expires after 10 minutes.
4. Both store each other (id, name, last address, a fresh random 32-byte shared key). B syncs at once.

## Transport
- TCP, port 47870. Frame = 4-byte big-endian length + JSON.
- Every payload is AES-256-GCM encrypted. AAD = `op|pairing-id` (or `op|sender-id`); responses use `resp|op|tag`.
- Keys: hello `SHA256("MYCASH-hello|secret")`, pair `SHA256("MYCASH-pair|secret|code")`, get/put the per-peer 32-byte key from pairing.
- Requests carry the sender's port and name, so a peer learns new addresses when the other side's IP changes.
- Implemented twice with the same protocol: Go (`desktop/syncnet`) and Java (`android/src/com/mysuite/mycash/net/SyncNode.java`).
  `tests/lan-e2e.js` checks go↔go, go↔java, java↔go, java↔java.

## Merge strategy
- All data is a map of records `id → {ts, dev, del?, ...}` (debts, borrowings, payments, items, monthly values).
- A sync round (`web/sync.js`): `get` the peer's document → merge locally → save → `put` the merged
  document back if the peer lacks something. `put` sends the etag read by `get`; if the peer changed in between
  it answers "conflict" and the round repeats (up to 4 tries).
- Per record **last writer wins**: higher `ts` wins; on a tie the higher device id, then the JSON text,
  decide (deterministic, both sides get the same result).
- Deletes are tombstones (`del: true`) so a delete wins over an older edit and is not revived.
- Monthly values have ids like `val|<item>|<YYYY-MM>` and payments `pay|<debt>|<YYYY-MM>`, so edits to
  different months or different items never conflict; only the same field edited on two devices does,
  and then the later edit wins.
- Clocks: `ts` is the device clock in ms. A device with a badly wrong clock can win/lose wrongly.

## Data model (schema 2, since v0.0.2)
- New record type `entry` (income, living cost or subscription with a schedule):
  `{type:'entry', kind:'income'|'cost'|'sub', name, amount (cents per charge), cat, method, note,
  sched:{cyc:'monthly'|'months'|'yearly'|'custom'|'once', every, unit:'m'|'w'|'d', start:'YYYY-MM-DD', day:1-31, last:bool},
  end:{type:'none'|'count'|'months'|'date', count, months, date}, src?}`.
- Changing an entry "from month X on" ends the old entry the day before and creates a new one (history stays).
- The wire protocol is unchanged; the native layers treat the document as opaque JSON.

## Migration from v0.0.1 (decision)
- v0.0.1 stored `item` records (income/cost/sub, recurring flag, cycle, start month) plus per-month `val`
  records (amount from that month on, or a stop marker). Months was the place to enter them.
- On load and after every sync, `C.migrate()` derives `entry` records from them. The legacy records are **never
  changed or deleted**, so nothing is lost and a v0.0.1 device keeps working with them.
- Each amount segment becomes one entry, id `mig|<itemId>|<segment start month>`, device `mig`,
  `ts` = newest ts of the legacy records involved. Two devices migrating independently therefore create
  byte-identical records (no duplicates after sync); a later user edit of such an entry wins by normal LWW.
  A stop marker ends the segment; the cycle (every N months) keeps its alignment; migrated entries charge on day 1.
  Non-recurring items become one-off entries (`cyc:'once'`).
- A marker record `migmark|<itemId>` remembers the legacy state. If a v0.0.1 device later edits a legacy item,
  its entries are derived again (this overrides edits made to those migrated entries on v0.0.2);
  if the item is deleted there, its entries are deleted too.
- "Months" is view-only from v0.0.2 on (only debt payments are entered there); new income/costs/subscriptions go to "Recurring".

## Data model (schema 3, since v0.0.3)
New record types (all normal LWW records, merge unchanged):
- `pm` payment method `{name, ptype:'bank'|'card'|'cash'|'paypal'|'other', note}`.
- `cred` creditor `{name, ctype:'person'|'institution', note}`.
- `bill` manual bill `{month:'YYYY-MM', provider, name, amount, cat, due:'YYYY-MM-DD', pmId, note}`.
- `bst` bill status, id `bst|<entryId or billId>|<YYYY-MM>` `{srcId, month, paid, paidDate, pmId, note}` – one per
  bill and month, so marking different bills/months on two devices never conflicts.
New fields: `entry.pmId`, `entry.provider`; `debt.credId`, `debt.label` (purpose); `pay.pmId`, `borrow.pmId`.
`debt.name` keeps the full name ("Laura · Vacation") and `entry.method` the payment method's name, so 0.0.2 devices
still show something sensible.
Manual bills count as living costs in the surplus. The bill status is tracking only (it does not change amounts).

## Migration from v0.0.2 (decision)
`C.migrate()` (on load and after every sync) only **adds** records, never changes or deletes existing ones:
- Every distinct payment-method text of an entry (case and spaces ignored: "Girokonto", "girokonto ", …) becomes a
  payment method `pmmig|<normalised text>` (name = the first spelling in sort order, type guessed).
- **Every 0.0.2 debt becomes its own creditor** `credmig|<debtId>` (name = debt name, person/institution guessed),
  instead of one "Unassigned" group. This matches the usual case (one debt per person/bank); debts of the same
  person are joined by moving them to one creditor (edit debt → creditor). A migrated creditor without debts is hidden.
- Both use fixed ids, `ts:1` and device `mig`, so devices migrating separately create identical records (no duplicates
  after sync) and every real edit wins. A record that already exists (also deleted) is never created again.
- Links are resolved when reading: an entry/payment without `pmId` uses its method text (migrated method first);
  a debt without a `credId` field uses `credmig|<id>`; a debt whose creditor was deleted shows under "Unassigned".

## Mixed versions
- v0.0.4 only changes the navigation (menu button instead of the tab bar); data and sync are the same as v0.0.3.
- v0.0.1 and v0.0.2 still pair and sync. v0.0.1 ignores the new record types but stores and forwards them.
- A v0.0.1 device does not show entries created on v0.0.2. Update all devices to v0.0.2 soon.
- v0.0.2 and v0.0.3 pair and sync; 0.0.2 stores and forwards `pm`, `cred`, `bill` and `bst` records unchanged.
  Limits of a 0.0.2 device: it does not show payment methods, creditors, bills or bill status; its surplus does not
  include manual bills; editing an entry there drops `pmId`/`provider` (the method name still links the payment
  method, the provider is lost); a debt payment entered there has no payment method; renaming a debt there changes
  `debt.name` only (0.0.3 keeps showing the purpose). Debts keep their creditor (0.0.2 edits keep unknown debt fields).
- `tests/lan-e2e.js` syncs a legacy item from one node with an entry from the other and checks both sides
  migrate to the same records; it also syncs payment methods, creditors, bills and bill status, a 0.0.2-style debt
  edit and payment, and 0.0.2 data migrated separately on both nodes (no duplicates).

## Device-local settings
- `prefs.json` (language, PDF orientation) is not synced.
- "Reset all data" deletes data, pairings, settings and a new device id is created; the WebView cache/storage
  (Android) or the WebView2 profile (Windows, removed on the automatic restart) is cleared too.
  Other paired devices keep their own copy.

## Limits (v0.0.3)
- No automatic discovery; the address comes from the QR or from the last request.
- Windows may ask to allow MYCASH in the firewall (the installer can add a private-network rule for TCP 47870).
- Sync only while both apps are open.
- Bill status is set by hand; MYCASH does not read bank statements.
