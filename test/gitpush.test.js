'use strict';
const { test } = require('node:test'); const assert = require('node:assert/strict'); const H = require('./helpers');
process.env.DATA_DIR = H.tmpDir('gp');
const GP = require('../lib/gitpush');
test('secrets and live data are never collected', () => {
  const r = GP.collect(GP.ROOT, '', { files: [], skipped: [] }).files.map(f => f.path);
  assert.ok(r.includes('index.js') && r.includes('.env.example'));
  assert.ok(!r.some(p => /(^|\/)\.env$|^auth\/|^data\/|node_modules|db\.json|\.log$/.test(p)), 'no secrets');
});
test('push needs a token, then force-updates the branch with one parentless commit', async () => {
  delete process.env.GITHUB_TOKEN; assert.match((await GP.push('x')).msg, /GITHUB_TOKEN/);
  process.env.GITHUB_TOKEN = 'tok'; const calls = []; const real = global.fetch;
  global.fetch = async (url, o) => { calls.push([o.method, url.replace('https://api.github.com', ''), o.body && JSON.parse(o.body)]); const j = /git\/blobs/.test(url) ? { sha: 'b' } : /git\/trees/.test(url) ? { sha: 't' } : /git\/commits/.test(url) ? { sha: 'abcdef123' } : /git\/ref\/heads/.test(url) ? { object: { sha: 'old' } } : {}; return { ok: true, status: 200, text: async () => JSON.stringify(j) }; };
  try { const r = await GP.push('hello'); assert.ok(r.ok, r.msg); const patch = calls.find(c => c[0] === 'PATCH'); assert.equal(patch[2].force, true); assert.equal(patch[2].sha, 'abcdef123');
    assert.deepEqual(calls.find(c => /git\/commits/.test(c[1]))[2].parents, []); assert.ok(!calls.some(c => c[2] && Array.isArray(c[2].tree) && c[2].tree.some(t => /(^|\/)\.env$/.test(t.path)))); }
  finally { global.fetch = real; }
});
