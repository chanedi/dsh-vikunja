/* Add a dedicated "disabled" badge key; interval.0 means manual-only. */
const fs = require('fs');
const FILE = 'C:/Users/chane/IdeaProjects/dsh-vikunja/client.js';
let src = fs.readFileSync(FILE, 'utf8');
const rep = (from, to, label) => {
  const n = src.split(from).length - 1;
  if (n !== 1) { console.error('ASSERT FAIL ' + label + ' matches=' + n); process.exit(1); }
  src = src.replace(from, to);
};

rep(
  "        'sync.enabled': 'Enabled',",
  "        'sync.enabled': 'Enabled',\n        'sync.disabled': 'Disabled',",
  'en dict',
);
rep(
  "        'sync.enabled': '启用',",
  "        'sync.enabled': '启用',\n        'sync.disabled': '已停用',",
  'zh dict',
);
rep(
  "s.enabled ? null : h('span', { className: 'dvk-source-off' }, tr('sync.interval.0')),",
  "s.enabled ? null : h('span', { className: 'dvk-source-off' }, tr('sync.disabled')),",
  'badge usage',
);

fs.writeFileSync(FILE, src);
console.log('OK: sync.disabled key added in en/zh and badge fixed');
