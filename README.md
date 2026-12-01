# MYCASH (MYSUITE)

Personal finance planner: debts with a running balance, flexible monthly payments, income, living costs and
subscriptions as recurring entries with their own schedule, payment methods, creditors (persons/institutions) with
sub-debts, a monthly bills list with paid/open status, immediate surplus/shortfall, month and global overviews, PDF export, euro in German format (1.234,56 €), local storage, LAN-only device sync.
Same app on Android and Windows. UI in German or English (Settings → General).

- Version: see `VERSION` (0.0.4). Android package ID: `com.mysuite.mycash` (stable, never change).
- Android: versionCode 4, versionName 0.0.4, minSdk 26 (Android 8.0), targetSdk 34.
- Windows: Windows 10/11 x64 with the Microsoft Edge WebView2 Runtime (preinstalled on Windows 11 and most Windows 10 PCs).

## Installation

Download the files from the latest release on the **Releases** page of this repository
(`MYCASH-<version>.apk` for Android, `MYCASH-<version>-setup.exe` for Windows). `SHA256SUMS` lists the checksums.

### Android
1. Open the release page on the phone and download `MYCASH-<version>.apk`.
2. Tap the downloaded file. Android asks to allow installing from this source (browser or file manager):
   **Settings → Allow from this source**, then go back and tap **Install**.
3. Google Play Protect may warn about an unknown app. Choose **More details → Install anyway**
   (MYCASH is not in the Play Store; it only talks to your own devices in the local network, never to the internet).
4. Updates: install the new APK over the old one. Data stays, because every version is signed with the same key.
   Do not uninstall first – uninstalling deletes the app data.

### Windows
1. Download `MYCASH-<version>-setup.exe` and start it. It installs for the current user only (no admin needed).
2. Windows SmartScreen may show "Windows protected your PC" because the installer is not code-signed:
   click **More info → Run anyway**.
3. If the WebView2 Runtime is missing, the installer offers to open Microsoft's download page.
4. The installer can add a firewall rule for sync (TCP 47870, private networks only); Windows asks for
   permission once. If you skip it, Windows may show a firewall prompt the first time MYCASH syncs:
   allow **private networks** only.
5. Updates: run the new setup; it replaces the program and keeps your data.
   Uninstall (Settings → Apps) keeps the data unless "Delete my data too" is ticked.

### Sync between devices
Both devices must be in the same home network and MYCASH must be open on both. On one device open
**Sync → Show pairing code**, on the other scan the QR code (Android) or paste the pairing text, then type the
6-digit code. After that, "Sync now" exchanges all changes. Nothing leaves your network.

## Using MYCASH
- **Navigation**: the round menu button at the bottom right opens the menu with all sections (Dashboard, Recurring,
  Months, Bills, Debts, Payment methods, Overview, Sync) and Settings; the current section is highlighted. It closes when
  you pick an item, tap the button (X) again, tap outside, press Escape or the Android back button.
- **Dashboard**: this month at a glance (income, costs, debt payments, surplus), next charges, quick buttons.
- **Months**: read-only view of each month with every charge. The only input here are the debt payments of the month.
- **Recurring** (DE "Fixposten"): income, living costs and subscriptions. Each entry has a schedule
  (monthly, every N months, yearly, custom every N days/weeks/months, or one-off), a first charge date,
  a charge day (1–31 or last day of month) and an end (no end, after N charges, after N months, or until a date).
  Changing the amount from a month on keeps the history of earlier months.
- **Bills** (DE "Rechnungen"): every living cost and subscription of a month plus bills you add by hand for bills that
  change every month (e.g. internet or phone per provider/company). Each bill has a big RED (open) / GREEN (paid) button;
  optional paid date and payment method. Totals paid/open per month, filter by month and provider.
  Living costs and subscriptions have a "Provider / company" field for this.
- **Debts**: grouped by creditor – a person or institution (e.g. *Laura*) with sub-debts that each have a purpose
  (*Vacation 300 €*, *Rent 400 €*), their own balance, payments and borrowing. The creditor card shows the total and
  expands/collapses; a sub-debt can be moved to another creditor.
- **Payment methods** (DE "Zahlungsarten"): bank accounts, cards, cash, PayPal … with type and note. Every recurring entry,
  debt payment, borrowing and bill has a "Paid with" choice; the tab shows how much goes out by method this month.
- **Overview**: all months and totals, payments per creditor.
- **PDF export**: A4 portrait or landscape, white background, simple tables, MYCASH mark and export date.
  *Month* and *Overview*; *Bills* (all companies or one, one month, a range or all months; status, amounts, dates,
  payment method, totals paid/open); *Creditor* (detailed debt page for one person/institution: every sub-debt with
  start amount, borrowing, payment history, remaining balance and the total).
  Android saves via the system "Save as" dialog and then offers Share/Open; Windows shows a Save dialog and then Open/Show in folder.
- **Settings** (last item in the menu): language, "Reset all data" (deletes data, pairings, settings and the app cache on this device only), Apps, About.
- Pop-ups close only with Escape (Android: back button), the X / Cancel button or by confirming – not by clicking outside.

## Stack
- `web/`: one shared UI (plain JS, no framework). `core.js` holds all money/date/schedule/carry-over/merge/migration
  logic, `i18n.js` the German texts (English text is the key), `pdf.js` a small offline PDF writer.
  `tools/build-web.py` inlines everything into one `index.html` and bundles the current MYSUITE app list
  (`$MYSUITE_APPS_JSON`, default `../mysuite/mysuite-apps.json` next to this repo; copy in `tools/brand/`).
- `android/`: Java WebView shell, built without Gradle (aapt2, javac, d8, zipalign, apksigner) via `android/build.sh`.
  ZXing for the QR scanner and QR display. The page reloads itself if the WebView renderer crashes.
- `desktop/`: Windows app in Go + go-webview2 (`desktop/build.sh` → `dist/MYCASH.exe`).
- `installer/`: NSIS per-user installer (`installer/build-installer.sh` → `dist/MYCASH-<v>-setup.exe`).

## Building
```sh
python3 tools/build-web.py                      # web UI (also run by the build scripts)
ANDROID_SDK=/path/to/android-sdk JAVA_HOME=/path/to/jdk17 android/build.sh   # needs build-tools 34 + platform 34
cd desktop && GO_WINRES=/path/to/go-winres ./build.sh                        # or go-winres on PATH
MAKENSIS=/path/to/makensis installer/build-installer.sh                     # or makensis on PATH (NSIS 3)
```

## Data
- Android: app files dir `mycash/` (survives updates; `allowBackup=false`).
- Windows: `%LOCALAPPDATA%\MYCASH\data\` (`data.json`, `sync.json`, `prefs.json`, `.bak` copies), log `%LOCALAPPDATA%\MYCASH\mycash.log`.
- Language and PDF orientation are per device (`prefs.json`), not synced.
- Data from 0.0.1 and 0.0.2 is migrated automatically on first start (see `docs/SYNC.md`); nothing is deleted.

## Signing
Release keystore: `keys/mycash-release.jks` (alias `mycash`, password in `keys/release.pass`).
Not in git. **Keep it and reuse it for every version**, otherwise Android cannot update the installed app.

## Tests
- `node tests/core.test.js`, `node tests/schedule.test.js`, `node tests/v3.test.js`, `node tests/i18n.test.js` – logic, schedules,
  migrations (0.0.1 → 0.0.2 → 0.0.3, fixture `tests/fixtures/doc-0.0.2.json`), payment methods, creditors, bills, PDF, translations
- `cd desktop && go test ./syncnet/` – Go sync node
- `node tests/lan-e2e.js go java` (also `go go`, `java go`, `java java`) – real TCP sync between Go and Java nodes,
  mixed 0.0.1/0.0.2/0.0.3 data (payment methods, creditors, bills, a 0.0.2-style edit), prefs and reset. Needs `GO_PEER` (built `desktop/cmd/mycash-peer`), `JAVA` and
  `JVMPEER_CP` (classes of `android/src/.../net` + `android/test/jvmpeer` and the ZXing jar).
- `node tests/ui-browser.js <out-dir>` – UI in headless Chromium with a mock bridge (screenshots, menu button and menu, 0.0.2 data opened in 0.0.3,
  all four PDF reports checked with `pdftotext`).
  Needs `PUPPETEER_CORE` (path to puppeteer-core) and `CHROME`.

Sync protocol, merge and data migration: `docs/SYNC.md`.
