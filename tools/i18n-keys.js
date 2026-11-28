// Lists every T('...') key used in web/app.js (used by tests/i18n.test.js and when adding strings).
'use strict';
const fs = require('fs'), path = require('path');
function keys(file) {
  const s = fs.readFileSync(file || path.join(__dirname, '..', 'web', 'app.js'), 'utf8'), out = new Set();
  let i = 0;
  for (;;) {
    i = s.indexOf("T('", i); if (i < 0) break;
    const prev = s[i - 1];
    if (prev && /[A-Za-z0-9_$.]/.test(prev)) { i += 3; continue; }
    let j = i + 3, k = '';
    while (j < s.length && s[j] !== "'") { if (s[j] === '\\') { k += s[j + 1]; j += 2; } else k += s[j++]; }
    out.add(k); i = j;
  }
  return [...out];
}
if (require.main === module) console.log(JSON.stringify(keys(), null, 1));
module.exports = { keys };
