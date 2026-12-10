'use strict';
const { test } = require('node:test'); const assert = require('node:assert/strict'); const H = require('./helpers');
process.env.DATA_DIR = H.tmpDir('otp');
const A = require('../lib/auth'), db = require('../lib/db');
const sent = []; let online = true;
A.hooks.sendDM = async (jid, text) => { if (!online) throw new Error('offline'); sent.push({ jid, text }); };
const code = () => /\*(\d{6})\*/.exec(sent[sent.length - 1].text)[1];
test('register, 2FA sign-in and forgot password send codes automatically', async () => {
  assert.equal((await A.register('2348555555555', 'otpuser', 'password123')).ok, true); assert.equal(sent.length, 1);
  const u = A.verifyRegister('2348555555555', code()).user; assert.ok(u);
  assert.equal((await A.setTwoFactor(u, true, 'wrongpass1')).ok, false); assert.equal((await A.setTwoFactor(u, true, 'password123')).ok, true);
  const bad = await A.login('otpuser', 'nope12345'); assert.equal(bad.ok, false); assert.equal(sent.length, 1);
  const r = await A.login('otpuser', 'password123'); assert.ok(r.need2fa && !r.user); assert.equal(sent.length, 2);
  assert.equal(A.verifyLogin(r.ticket, '000000' === code() ? '111111' : '000000').ok, false);
  const again = await A.login('otpuser', 'password123'); assert.ok(again.need2fa); assert.equal(sent.length, 2, 'no second code inside a minute');
  assert.equal(A.verifyLogin(again.ticket, code()).ok, true); assert.equal(A.verifyLogin(again.ticket, code()).ok, false, 'single use');
  assert.equal((await A.forgot('otpuser')).ok, true); assert.equal(sent.length, 3); assert.match(sent[2].text, /password reset/);
});
test('a code made while the bot is offline is delivered when it comes back', async () => {
  const n = sent.length; online = false; assert.equal((await A.register('2348666666666', 'later', 'password123')).ok, true); assert.equal(sent.length, n);
  online = true; await A.flush(); assert.equal(sent.length, n + 1); await A.flush(); assert.equal(sent.length, n + 1, 'sent once');
  assert.equal(A.verifyRegister('2348666666666', code()).ok, true); assert.ok(db.data.users['2348666666666@s.whatsapp.net'].auth);
});
