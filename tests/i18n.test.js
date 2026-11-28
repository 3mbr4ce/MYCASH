// Every text used in the UI has a German translation: node tests/i18n.test.js
'use strict';
const assert = require('assert');
const I = require('../web/i18n.js'), C = require('../web/core.js');
const { keys } = require('../tools/i18n-keys.js');
const extra = C.COST_CATEGORIES.concat(['Streaming', 'Music', 'Software', 'Cloud', 'Gaming', 'News', 'Fitness', 'Insurance', 'Mobile', 'Other',
  'Negative amounts are not allowed', 'Invalid amount', 'Use at most 2 decimals', 'Amount too large']);
const all = keys().concat(extra), missing = all.filter(k => !(k in I.DE));
let failed = 0;
try { assert.deepStrictEqual(missing, []); console.log('ok   ' + all.length + ' texts have a German translation'); } catch (e) { failed++; console.log('FAIL missing German texts:\n  ' + missing.join('\n  ')); }
try {
  for (const k of all) { // placeholders must survive translation
    const ph = (k.match(/\{[a-z]+\}/g) || []).sort().join(), de = (I.DE[k] || '').match(/\{[a-z]+\}/g) || [];
    assert.strictEqual(de.sort().join(), ph, k);
  }
  assert.strictEqual(I.t('de', '{n} paired devices', { n: 3 }), '3 gekoppelte Geräte');
  assert.strictEqual(I.t('en', '{n} paired devices', { n: 3 }), '3 paired devices');
  assert.strictEqual(I.key('de', 'Versicherung'), 'Insurance');
  assert.strictEqual(I.months('de')[2], 'März');
  console.log('ok   placeholders and lookups');
} catch (e) { failed++; console.log('FAIL ' + e.message); }
console.log('\n' + (failed ? failed + ' failed' : 'all passed'));
process.exit(failed ? 1 : 0);
