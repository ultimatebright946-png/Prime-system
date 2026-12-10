'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
process.env.ARCH_DM_WAIT_MS = '10'; process.env.ARCH_GROUP_WAIT_MS = '10'; process.env.ARCH_CAP_MS = '50'; process.env.OPENAI_API_KEY = 'sk-test-key';
const AI = require('../lib/ai'); let reply = 'Noted, Hunter.'; let calls = 0; AI.chat = async () => { calls++; return reply; };
const C = require('../lib/conversation');
const wait = ms => new Promise(r => setTimeout(r, ms));
function mk(extra) { const out = { said: [], reacts: [] }; const c = C.create(Object.assign({ info: () => '', send: { say: async (j, t, q) => { out.said.push({ j, t, q }); }, react: async (j, e) => { out.reacts.push(e); return true; } } }, extra || {})); return { c, out }; }
const ev = (o) => Object.assign({ chatId: 'g@g.us', kind: 'group', person: 'p1', name: 'Ash', text: 'architect what is my rank', id: 'm' + Math.random(), key: { key: { id: 'k' } }, ts: Date.now(), addressed: false }, o);
test('replies when addressed by name, and batches a burst into one answer', async () => {
  reply = 'Weak. Train.'; calls = 0; const { c, out } = mk();
  c.onMessage(ev({})); c.onMessage(ev({ text: 'architect hello??' })); await wait(120);
  assert.equal(out.said.length, 1); assert.equal(calls, 1); assert.equal(out.said[0].t, 'Weak. Train.');
});
test('silent, react and multi-bubble answers follow the protocol', async () => {
  let r = mk(); reply = 'SILENT'; r.c.onMessage(ev({ addressed: true })); await wait(100); assert.equal(r.out.said.length, 0);
  r = mk(); reply = 'REACT 🔥'; r.c.onMessage(ev({ addressed: true })); await wait(100); assert.deepEqual(r.out.reacts, ['🔥']);
  r = mk(); reply = 'one\n---\ntwo\n---\nthree\n---\nfour'; r.c.onMessage(ev({ addressed: true })); await wait(100); assert.equal(r.out.said.length, 3);
});
test('plain group chatter is ignored, but the same person is followed up right after an answer', async () => {
  reply = 'Hm.'; const { c, out } = mk();
  c.onMessage(ev({ text: 'lol nice', person: 'p9' })); await wait(80); assert.equal(out.said.length, 0);
  c.onMessage(ev({ addressed: true })); await wait(100); assert.equal(out.said.length, 1);
  reply = 'Still weak.'; c.onMessage(ev({ text: 'why though' })); await wait(100); assert.equal(out.said.length, 2);
  c.onMessage(ev({ text: 'hey @someone', mentionedOthers: true })); await wait(100); assert.equal(out.said.length, 2);
});
test('DMs always get an answer, it never repeats itself, and a locked bot stays quiet', async () => {
  reply = 'Same line again.'; let r = mk(); r.c.onMessage(ev({ kind: 'dm', chatId: 'd@s.whatsapp.net' })); await wait(80); r.c.onMessage(ev({ kind: 'dm', chatId: 'd@s.whatsapp.net', text: 'again' })); await wait(120);
  assert.equal(r.out.said.length, 1, 'the repeated wording is dropped');
  r = mk({ locked: () => true }); r.c.onMessage(ev({ addressed: true })); await wait(80); assert.equal(r.out.said.length, 0);
  r = mk({ isOn: () => false }); r.c.onMessage(ev({ addressed: true })); await wait(80); assert.equal(r.out.said.length, 0);
});
test('parse helpers', () => {
  assert.equal(C.parse('SILENT', { maxBubbles: 3, maxChars: 50 }).action, 'silent');
  assert.equal(C.parse('Architect: hi there', { maxBubbles: 3, maxChars: 50 }).bubbles[0], 'hi there');
  assert.ok(C.repeats(['Same line again.'], ['same line again'], 6)); assert.ok(C.inLoop(['You are weak today'], ['you are weak a', 'you are weak b', 'you are weak c']));
});
