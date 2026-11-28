/* MYCASH texts: English is the key, German the translation (default language: German).
 * t(lang, key, vars) replaces {name} placeholders (no regex). Missing translations fall back to English. */
(function (root) {
  'use strict';
  var DE = {
    'Close (Esc)': 'Schließen (Esc)', 'Cancel': 'Abbrechen', 'Income': 'Einnahmen', 'Subscription': 'Abo', 'Living cost': 'Lebenskosten',
    'Subscriptions': 'Abos', 'Living costs': 'Lebenskosten', 'the last day': 'letzten Tag', 'day {d}': 'Tag {d}',
    'One-off on {d}': 'Einmalig am {d}', 'Weekly': 'Wöchentlich', 'Every {n} weeks': 'Alle {n} Wochen', 'Daily': 'Täglich',
    'Every {n} days': 'Alle {n} Tage', 'Monthly on {d}': 'Monatlich am {d}', 'Yearly on {d}': 'Jährlich am {d}',
    'Every {n} months on {d}': 'Alle {n} Monate am {d}', 'no end date': 'ohne Ende', '{n} charges, last on {d}': '{n} Abbuchungen, letzte am {d}',
    'for {n} months': 'für {n} Monate', 'last on {d}': 'letzte am {d}', 'until {d}': 'bis {d}', 'on {d}': 'am {d}',
    'Could not save': 'Speichern fehlgeschlagen', 'Dashboard': 'Dashboard', 'Months': 'Monate', 'Recurring': 'Fixposten', 'Debts': 'Schulden',
    'Overview': 'Übersicht', 'Sync': 'Sync', 'Settings': 'Einstellungen', 'Minimize': 'Minimieren', 'Maximize': 'Maximieren', 'Close': 'Schließen',
    'Sync off': 'Sync aus', 'port in use': 'Port belegt', '1 paired device': '1 gekoppeltes Gerät', '{n} paired devices': '{n} gekoppelte Geräte',
    'No paired devices': 'Keine gekoppelten Geräte', 'Previous month': 'Vorheriger Monat', 'Next month': 'Nächster Monat', 'Today': 'Heute',
    'Shortfall': 'Fehlbetrag', 'Surplus': 'Überschuss',
    'Your planned spending is higher than your income this month.': 'Deine geplanten Ausgaben sind diesen Monat höher als deine Einnahmen.',
    'Left over after income, costs, subscriptions and debt payments.': 'Bleibt übrig nach Einnahmen, Kosten, Abos und Schuldenzahlungen.',
    'Borrowed cash': 'Geliehenes Geld', 'Debt payments': 'Schuldenzahlungen', 'Remaining debt': 'Restschulden', 'No debts yet.': 'Noch keine Schulden.',
    '{a} open of {b} · end of {m}': '{a} offen von {b} · Ende {m}', 'Paid off': 'Abbezahlt', 'Next 30 days': 'Nächste 30 Tage',
    'No charges in the next 30 days.': 'Keine Buchungen in den nächsten 30 Tagen.', 'Add recurring entries': 'Fixposten anlegen', 'today': 'heute',
    'PDF export': 'PDF-Export', 'New entry': 'Neuer Eintrag', 'Quick access': 'Schnellzugriff', 'No open debts in {m}.': 'Keine offenen Schulden im {m}.',
    'Add debt': 'Schuld hinzufügen', 'Enter what you want to pay on each debt this month.': 'Trage ein, was du diesen Monat auf jede Schuld zahlen willst.',
    'Payment to {n}': 'Zahlung an {n}', 'Owed at start': 'Stand zu Beginn', 'Borrowed': 'Geliehen', 'Left after': 'Danach offen',
    'more than owed': 'mehr als offen', 'Export PDF': 'PDF exportieren',
    'Income, living costs and subscriptions come from Recurring. Here you only plan the debt payments.': 'Einnahmen, Lebenskosten und Abos kommen aus den Fixposten. Hier planst du nur die Schuldenzahlungen.',
    'Open Recurring': 'Fixposten öffnen', 'Nothing in {m}.': 'Nichts im {m}.', '{a} each': 'je {a}',
    'Enter regular income, fixed costs and subscriptions once. Each runs like a standing order (Dauerauftrag): without end, for a number of charges or months, or until a date. Months shows them automatically.':
      'Trage regelmäßige Einnahmen, Fixkosten und Abos einmal ein. Jeder Eintrag läuft wie ein Dauerauftrag: ohne Ende, für eine Anzahl Abbuchungen oder Monate oder bis zu einem Datum. Unter Monate erscheinen sie automatisch.',
    'ended': 'beendet', 'starts {d}': 'ab {d}', 'month': 'Monat', 'next {d}': 'nächste {d}', 'No entries yet.': 'Noch keine Einträge.',
    'Add income': 'Einnahme hinzufügen', 'Add subscription': 'Abo hinzufügen', 'Add living cost': 'Lebenskosten hinzufügen',
    'Hide ended entries': 'Beendete Einträge ausblenden', 'Show {n} ended entries': '{n} beendete Einträge anzeigen', 'Total owed': 'Schulden gesamt',
    '{a} open of {b} · end of {m} (includes payments planned up to then)': '{a} offen von {b} · Ende {m} (inkl. bis dahin geplanter Zahlungen)',
    'Add every debt once with its name and the amount you owe now. Payments you plan in a month lower it, borrowing more raises it.':
      'Lege jede Schuld einmal mit Namen und dem aktuell offenen Betrag an. Zahlungen, die du in einem Monat planst, senken ihn, neues Leihen erhöht ihn.',
    'Start': 'Start', 'Paid': 'Bezahlt', 'After all planned': 'Nach allen geplanten', 'Borrowed more': 'Mehr geliehen', 'All debts': 'Alle Schulden',
    'paid off': 'abbezahlt', 'after all planned: {a}': 'nach allen geplanten: {a}', 'Month by month': 'Monat für Monat', 'Month': 'Monat',
    'Still owed': 'Noch offen', 'Payments per debt': 'Zahlungen je Schuld', 'left': 'offen', 'In': 'Ein', 'Costs': 'Kosten',
    'This device': 'Dieses Gerät', 'Name shown on your other devices · tap to change': 'Name auf deinen anderen Geräten · tippen zum Ändern',
    'Ready on your local network': 'Bereit im lokalen Netzwerk', 'Sync is off': 'Sync ist aus', 'could not open port': 'Port konnte nicht geöffnet werden',
    'no network address': 'keine Netzwerkadresse', 'port': 'Port',
    'Devices talk to each other directly in your home network. No internet, no cloud. Keep MYCASH open on both devices while syncing.':
      'Die Geräte sprechen direkt in deinem Heimnetz miteinander. Kein Internet, keine Cloud. Lass MYCASH beim Sync auf beiden Geräten offen.',
    'Pair a device': 'Gerät koppeln', 'On one device show the code, on the other scan it. Then type the 6-digit code that appears.':
      'Zeige auf einem Gerät den Code, scanne ihn auf dem anderen. Gib dann den 6-stelligen Code ein, der erscheint.',
    'Show pairing code': 'Kopplungscode zeigen', 'Scan code': 'Code scannen', 'Enter pairing text': 'Kopplungstext eingeben',
    'Paired devices': 'Gekoppelte Geräte', 'Sync all': 'Alle syncen', 'No paired devices yet.': 'Noch keine gekoppelten Geräte.',
    'synced {t}': 'gesynct {t}', 'never synced': 'noch nie gesynct', 'Syncing…': 'Synct…', 'Sync now': 'Jetzt syncen', 'Remove': 'Entfernen',
    'How merging works': 'So wird zusammengeführt',
    'Every debt, payment and recurring entry is kept as its own record with the time of its last change. When two devices sync, each record keeps the newest version, so edits on different devices never overwrite each other unless both changed the same record; then the later change wins. Deleted records stay deleted on all devices.':
      'Jede Schuld, Zahlung und jeder Fixposten ist ein eigener Datensatz mit dem Zeitpunkt der letzten Änderung. Beim Sync behält jeder Datensatz die neueste Version. Änderungen auf verschiedenen Geräten überschreiben sich also nur, wenn beide denselben Datensatz geändert haben; dann gewinnt die spätere Änderung. Gelöschtes bleibt auf allen Geräten gelöscht.',
    'Use MYCASH 0.0.2 on all paired devices: version 0.0.1 still syncs, but it does not show the new recurring entries.':
      'Nutze MYCASH 0.0.2 auf allen gekoppelten Geräten: Version 0.0.1 synct weiterhin, zeigt die neuen Fixposten aber nicht an.',
    'just now': 'gerade eben', '{n} min ago': 'vor {n} Min.', '{n} h ago': 'vor {n} Std.', 'use e.g. 1.234,56': 'z. B. 1.234,56',
    'Remove {n}? Remove MYCASH’s pairing on the other device too.': '{n} entfernen? Entferne die Kopplung auch auf dem anderen Gerät.',
    'device': 'Gerät', 'Amount': 'Betrag', 'Enter an amount': 'Bitte einen Betrag eingeben', 'Enter a name': 'Bitte einen Namen eingeben',
    'Edit entry': 'Eintrag bearbeiten', 'Last day of the month': 'Letzter Tag des Monats', 'Name': 'Name', 'Amount per charge': 'Betrag je Abbuchung',
    'When it is charged': 'Wann wird gebucht', 'Monthly': 'Monatlich', 'Every N months': 'Alle N Monate', 'Yearly': 'Jährlich', 'Custom': 'Eigenes Intervall',
    'One-off': 'Einmalig', 'Every': 'Alle', 'Unit': 'Einheit', 'days': 'Tage', 'weeks': 'Wochen', 'months': 'Monate', 'First charge': 'Erste Abbuchung',
    'Charge day': 'Buchungstag', 'Ends': 'Endet', 'Never': 'Nie', 'After N charges': 'Nach N Abbuchungen', 'After N months': 'Nach N Monaten',
    'On a date': 'An einem Datum', 'Number of charges': 'Anzahl Abbuchungen', 'Number of months': 'Anzahl Monate',
    'Last possible charge date': 'Letztes mögliches Buchungsdatum', 'Note (optional)': 'Notiz (optional)',
    'Apply changes to amount or schedule': 'Änderungen an Betrag oder Rhythmus gelten', 'From a month on': 'Ab einem Monat',
    'All charges, also past ones': 'Für alle Abbuchungen, auch vergangene', 'From month': 'Ab Monat', 'Earlier months keep the old values.': 'Frühere Monate behalten die alten Werte.',
    'Delete': 'Löschen', 'Add': 'Hinzufügen', 'Save': 'Speichern', 'Category': 'Kategorie', 'Category (optional)': 'Kategorie (optional)',
    'Account (optional)': 'Konto (optional)', 'Payment method / account (optional)': 'Zahlungsart / Konto (optional)', 'Salary': 'Gehalt',
    'Streaming': 'Streaming', 'Rent': 'Miete', 'Date': 'Datum', 'Charges: {l}': 'Abbuchungen: {l}', 'No charge with these settings.': 'Mit diesen Angaben gibt es keine Abbuchung.',
    'Enter a valid date': 'Bitte ein gültiges Datum eingeben', 'Enter a number from 1 to 999': 'Bitte eine Zahl von 1 bis 999 eingeben',
    'Enter the number of charges': 'Bitte die Anzahl der Abbuchungen eingeben', 'Enter the number of months': 'Bitte die Anzahl der Monate eingeben',
    'The end date must be after the first charge': 'Das Enddatum muss nach der ersten Abbuchung liegen', '{n} added': '{n} hinzugefügt',
    'No charges left after that month': 'Ab diesem Monat gibt es keine Abbuchungen mehr', 'Saved': 'Gespeichert',
    'Delete {n} in all months?': '{n} in allen Monaten löschen?', 'Schedule': 'Rhythmus', 'In {m}': 'Im {m}', 'Next charge': 'Nächste Buchung',
    'Account': 'Konto', 'Payment method': 'Zahlungsart', 'Note': 'Notiz', 'Edit in Recurring': 'In Fixposten bearbeiten', 'OK': 'OK',
    'Bank loan, Max, credit card…': 'Bankkredit, Max, Kreditkarte…', 'Amount owed now': 'Aktuell offener Betrag', 'Owed now (end of {m})': 'Offen jetzt (Ende {m})',
    'Start amount': 'Startbetrag', 'Start month': 'Startmonat', 'History': 'Verlauf', 'start': 'Start', 'paid': 'bezahlt', 'borrowed': 'geliehen',
    'Delete {n} with all its payments?': '{n} mit allen Zahlungen löschen?', 'Raises what you owe {n}.': 'Erhöht, was du {n} schuldest.',
    'Amount borrowed': 'Geliehener Betrag', 'I got this as money – add it to that month’s money in': 'Ich habe das als Geld bekommen – zu den Einnahmen des Monats zählen',
    'Month is before the debt starts': 'Der Monat liegt vor dem Start der Schuld', 'All MY apps': 'Alle MY-Apps', 'Paused': 'Pausiert',
    'This is {t}. List bundled {d}.': 'Das ist {t}. Liste vom {d}.', 'Device name': 'Gerätename', 'Shown on your other devices': 'Wird auf deinen anderen Geräten angezeigt',
    'Browser preview': 'Browser-Vorschau', 'Language': 'Sprache', 'Amounts always use the German format, e.g. 1.234,56 €.': 'Beträge stehen immer im deutschen Format, z. B. 1.234,56 €.',
    'Reset all data': 'Alle Daten zurücksetzen',
    'Deletes everything MYCASH stored on this device: debts, payments, recurring entries, pairings with other devices, the device name, settings and the app cache.':
      'Löscht alles, was MYCASH auf diesem Gerät gespeichert hat: Schulden, Zahlungen, Fixposten, Kopplungen mit anderen Geräten, den Gerätenamen, Einstellungen und den App-Cache.',
    'Reset all data…': 'Alle Daten zurücksetzen…', 'About': 'Über', 'All data stays on your devices. Sync only works in your local network.': 'Alle Daten bleiben auf deinen Geräten. Sync funktioniert nur im lokalen Netzwerk.',
    'Done': 'Fertig', 'Reset all data?': 'Alle Daten zurücksetzen?', 'This deletes on this device:': 'Das löscht auf diesem Gerät:',
    'all debts, payments and borrowings': 'alle Schulden, Zahlungen und Leihgaben', 'all recurring income, living costs and subscriptions': 'alle Fixposten: Einnahmen, Lebenskosten und Abos',
    'all pairings with other devices and this device’s sync identity': 'alle Kopplungen mit anderen Geräten und die Sync-Identität dieses Geräts',
    'settings, language and the app cache': 'Einstellungen, Sprache und den App-Cache',
    'Paired devices keep their own copy. Remove the pairing there too, otherwise the next sync brings the data back.': 'Gekoppelte Geräte behalten ihre eigene Kopie. Entferne die Kopplung auch dort, sonst bringt der nächste Sync die Daten zurück.',
    'I understand that this cannot be undone.': 'Mir ist klar, dass das nicht rückgängig gemacht werden kann.', 'Continue': 'Weiter', 'DELETE': 'LÖSCHEN',
    'Last step': 'Letzter Schritt', 'Type {w} to delete all MYCASH data on this device.': 'Tippe {w}, um alle MYCASH-Daten auf diesem Gerät zu löschen.',
    'Delete everything': 'Alles löschen', 'Reset failed': 'Zurücksetzen fehlgeschlagen', 'All data deleted. MYCASH restarts…': 'Alle Daten gelöscht. MYCASH startet neu…',
    'DIN A4 report with white background and simple tables.': 'DIN-A4-Bericht mit weißem Hintergrund und einfachen Tabellen.', 'Report': 'Bericht',
    'Orientation': 'Ausrichtung', 'Portrait': 'Hochformat', 'Landscape': 'Querformat', 'Create PDF': 'PDF erstellen', 'PDF could not be created': 'PDF konnte nicht erstellt werden',
    'PDF could not be saved': 'PDF konnte nicht gespeichert werden', 'Share': 'Teilen', 'Open': 'Öffnen', 'Show in folder': 'Im Ordner zeigen', 'PDF saved': 'PDF gespeichert',
    'Exported {d}, {t}': 'Exportiert am {d}, {t}', 'Export from MYCASH': 'Export aus MYCASH', 'Page {i} of {n}': 'Seite {i} von {n}', 'Summary': 'Zusammenfassung',
    'Item': 'Posten', 'No entries': 'Keine Einträge', 'Charged on': 'Gebucht am', 'Total': 'Summe', 'No open debts': 'Keine offenen Schulden', 'Debt': 'Schuld',
    'Payment': 'Zahlung', 'Monthly report {m}': 'Monatsbericht {m}', 'Income, living costs, subscriptions and debt payments': 'Einnahmen, Lebenskosten, Abos und Schuldenzahlungen',
    'as of end of {m}': 'Stand Ende {m}', 'Remaining': 'Offen', 'Subs': 'Abos', 'Payments': 'Zahlungen', 'first {n} debts; use landscape for more': 'erste {n} Schulden; Querformat zeigt mehr',
    'No payments planned': 'Keine Zahlungen geplant', '{a} to {b} · debts and monthly cash flow': '{a} bis {b} · Schulden und monatlicher Geldfluss',
    'On your other device open MYCASH → Sync → Scan code.': 'Öffne auf dem anderen Gerät MYCASH → Sync → Code scannen.',
    'On your other device open MYCASH → Sync → Scan code (phone) or Enter pairing text.': 'Öffne auf dem anderen Gerät MYCASH → Sync → Code scannen (Handy) oder Kopplungstext eingeben.',
    'This device has no network address. Connect to your Wi-Fi first.': 'Dieses Gerät hat keine Netzwerkadresse. Verbinde es zuerst mit deinem WLAN.',
    'Pairing text (for a PC without camera)': 'Kopplungstext (für einen PC ohne Kamera)', 'Copy text': 'Text kopieren',
    'Waiting for the other device… valid for 10 minutes.': 'Warte auf das andere Gerät… 10 Minuten gültig.', '{n} wants to pair. Type this code on it:': '{n} möchte koppeln. Gib dort diesen Code ein:',
    'A device': 'Ein Gerät', 'Wrong code entered {n}x': '{n}× falscher Code', 'Never type this code anywhere else.': 'Gib diesen Code nirgendwo sonst ein.',
    'Paired with {n}': 'Gekoppelt mit {n}', 'Pairing failed': 'Kopplung fehlgeschlagen', 'Try again': 'Nochmal versuchen', 'Copied': 'Kopiert',
    'On the other device tap “Show pairing code” and copy the text under the QR code.': 'Tippe auf dem anderen Gerät auf „Kopplungscode zeigen“ und kopiere den Text unter dem QR-Code.',
    'Pairing text': 'Kopplungstext', 'Connect': 'Verbinden', 'Pairing…': 'Koppeln…', 'Connecting to the other device…': 'Verbinde mit dem anderen Gerät…',
    'Could not connect': 'Keine Verbindung', 'failed': 'fehlgeschlagen', 'Both devices must be in the same network and MYCASH must be open on the other one.':
      'Beide Geräte müssen im selben Netzwerk sein und MYCASH muss auf dem anderen Gerät offen sein.', 'Confirm pairing': 'Kopplung bestätigen',
    'Type the 6-digit code shown on {n}.': 'Gib den 6-stelligen Code ein, der auf {n} angezeigt wird.', 'Pair': 'Koppeln', 'Syncing now…': 'Synce jetzt…',
    'Synced with {n}': 'Gesynct mit {n}', 'new data received': 'neue Daten empfangen', 'sent changes': 'Änderungen gesendet',
    'Stored data could not be read – started empty (old file kept as backup)': 'Gespeicherte Daten waren nicht lesbar – leer gestartet (alte Datei als Sicherung behalten)',
    'General': 'Allgemein', 'Data': 'Daten', 'Apps': 'Apps',
    // categories (stored as the English key, shown translated)
    'Utilities': 'Nebenkosten', 'Food': 'Lebensmittel', 'Transport': 'Mobilität', 'Insurance': 'Versicherung', 'Phone & internet': 'Handy & Internet',
    'Health': 'Gesundheit', 'Household': 'Haushalt', 'Leisure': 'Freizeit', 'Other': 'Sonstiges', 'Music': 'Musik', 'Software': 'Software', 'Cloud': 'Cloud',
    'Gaming': 'Gaming', 'News': 'Nachrichten', 'Fitness': 'Fitness', 'Mobile': 'Mobilfunk',
    // core.js / native messages
    'Negative amounts are not allowed': 'Negative Beträge sind nicht erlaubt', 'Invalid amount': 'Ungültiger Betrag', 'Use at most 2 decimals': 'Höchstens 2 Nachkommastellen',
    'Amount too large': 'Betrag zu groß', 'Camera permission is needed to scan. You can also use Enter pairing text.': 'Zum Scannen wird die Kamera-Berechtigung gebraucht. Du kannst auch den Kopplungstext eingeben.'
  };
  var MONTHS = { en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    de: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'] };
  var SHORT = { en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    de: ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'] };

  function fill(s, v) {
    if (!v) return s;
    for (var k in v) s = s.split('{' + k + '}').join(String(v[k]));
    return s;
  }
  function t(lang, key, vars) { return fill(lang === 'de' && DE[key] ? DE[key] : key, vars); }
  /** Translated label -> stored key (e.g. "Versicherung" -> "Insurance"); unknown text is returned as is. */
  function key(lang, label) {
    if (lang !== 'de' || !label) return label;
    for (var k in DE) if (DE[k] === label) return k;
    return label;
  }
  var api = { t: t, key: key, DE: DE, months: function (l) { return MONTHS[l] || MONTHS.en; }, short: function (l, m) { return (SHORT[l] || SHORT.en)[m - 1]; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MCI18n = api;
})(this);
