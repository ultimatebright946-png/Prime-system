const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'arc-'));
const R = require('../lib/arcrpg');
test('new user starts at level 1 with starter gear', () => { const u = R.getUser('a@s.whatsapp.net'); assert.equal(u.level, 1); assert.deepEqual(u.weapons, ['Rusty Dagger']); });
test('xp persists and levels up (old code lost this)', () => { const r = R.addXp('b@s.whatsapp.net', 250); assert.equal(r.leveled, true); assert.equal(R.getUser('b@s.whatsapp.net').level, 2); assert.equal(R.getUser('b@s.whatsapp.net').xp, 150); });
test('big xp gives several levels and achievements', () => { const r = R.addXp('c@s.whatsapp.net', 100000); assert.ok(r.user.level >= 20); assert.ok(r.user.achievements.includes('⭐ Level 10 - Rising Hunter')); });
test('counters unlock achievements', () => { const r = R.bump('d@s.whatsapp.net', 'kills', 10); assert.ok(r.unlocked.includes('☠️ 10 Kills - Slayer')); });
test('ranks', () => { assert.match(R.getRank(100), /SHADOW MONARCH/); assert.match(R.getRank(1), /E-RANK/); });
test('creator card', () => { assert.equal(R.CREATOR_CARD.xp, 9999); assert.equal(R.CREATOR_CARD.level, 100); });
