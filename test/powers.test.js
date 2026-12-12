'use strict';
const { test } = require('node:test'); const assert = require('node:assert/strict'); const H = require('./helpers');
process.env.DATA_DIR = H.tmpDir('powers'); process.env.OWNER_NUMBER = '2348000000000';
const db = require('../lib/db'), HU = require('../lib/hunter'), C = require('../lib/combat'), MON = require('../lib/monarchs'), reg = require('../lib/registry'), P = require('../lib/powers');
['general', 'media', 'social', 'admin', 'economy', 'quest', 'web', 'guide', 'meters', 'play', 'guild', 'roles', 'owner', 'staff'].forEach(f => require('../commands/' + f));
require('../lib/legacy').apply(); ['hunter', 'monarch', 'dungeon', 'extra', 'powers'].forEach(f => require('../commands/' + f));
const ctx = (u, extra) => { const out = []; return Object.assign({ u, isOwner: false, isGroup: true, args: [], full: '', cmd: '', jid: 'g@g.us', target: () => null, reply: t => { out.push(t); return Promise.resolve(); }, out }, extra || {}); };
test('every seat has 3 abilities + an ultimate power', () => {
  MON.SEATS.forEach(s => assert.equal(P.POWERS.filter(p => p.seat === s.id).length, 4, s.id));
  assert.ok(P.byName('Rain of the Phantom Light') && P.byName('Rain of the Phantom Light').seat === 'light');
});
test('only the Light Ruler can use Rain of the Phantom Light; only the Shadow Monarch can arise', async () => {
  const hunter = db.getUser('2349100000001@s.whatsapp.net', 'Plain'), light = db.getUser('2349100000002@s.whatsapp.net', 'Lumi'), sh = db.getUser('2349100000003@s.whatsapp.net', 'Jin');
  assert.ok(MON.appoint(light, 'light', 'ruler').ok); assert.ok(MON.appoint(sh, 'shadow', 'monarch').ok);
  let c = ctx(hunter); await reg.get('rainofthephantomlight').fn(c); assert.match(c.out[0], /🔒/);
  c = ctx(light); await reg.get('rainofthephantomlight').fn(c); assert.ok(!/🔒/.test(c.out[0]), c.out[0]);
  c = ctx(light); await reg.get('arise').fn(c); assert.match(c.out[0], /🔒/);
  c = ctx(hunter); await reg.get('arise').fn(c); assert.match(c.out[0], /🔒/);
  c = ctx(sh); await reg.get('arise').fn(c); assert.ok(!/🔒/.test(c.out[0]), c.out[0]);
  c = ctx(sh); await reg.get('rainofthephantomlight').fn(c); assert.match(c.out[0], /🔒/, 'a different Monarch cannot use it');
  c = ctx(hunter, { isOwner: true }); await reg.get('rainofthephantomlight').fn(c); assert.ok(!/🔒/.test(c.out[0]), 'Creator may');
});
test('power is a real combat action that hurts the enemy', () => {
  const l = db.getUser('2349100000002@s.whatsapp.net', 'Lumi'); l.level = 100; HU.of(l); assert.ok(C.startHunt(l, 'pve').ok);
  const f = C.fightOf(l), me = f.p.find(x => x.uid === l.id), foe = f.p.find(x => x.uid !== l.id), before = foe.hp; me.mp = 999;
  const r = C.act(l, 'power', P.byName('Rain of the Phantom Light')); assert.ok(r.ok, r.text); assert.ok(foe.hp < before || r.done);
});
test('dailyquest streak and lore work', async () => {
  const u = db.getUser('2349100000004@s.whatsapp.net', 'Dq'); let c = ctx(u, { args: ['complete'], full: 'complete' }); await reg.get('dailyquest').fn(c); assert.match(c.out[0], /QUEST COMPLETE/);
  c = ctx(u, { args: ['complete'], full: 'complete' }); await reg.get('dailyquest').fn(c); assert.match(c.out[0], /already/);
  c = ctx(u, { args: ['jinwoo'], full: 'jinwoo' }); await reg.get('lore').fn(c); assert.match(c.out[0], /SUNG JINWOO/);
});
test('armies: only Monarchs/Rulers, each with its own kind', async () => {
  const X = require('../lib/extra'), plain = db.getUser('2349100000010@s.whatsapp.net', 'Pl'), dr = db.getUser('2349100000011@s.whatsapp.net', 'Dra'), ib = db.getUser('2349100000012@s.whatsapp.net', 'Ibo');
  assert.ok(MON.appoint(dr, 'dragon', 'monarch').ok); assert.ok(MON.appoint(ib, 'ironbody', 'monarch').ok);
  assert.equal(X.offer(plain, 'Orc', false), null); assert.ok(!X.extract(plain).ok); let c = ctx(plain); await reg.get('army').fn(c); assert.match(c.out[0], /🔒/);
  X.offer(dr, 'Orc', true); let r = X.extract(dr, true); assert.ok(r.ok && /DRAGON HOST/.test(r.msg) && X.UNITS.dragon.includes(r.name), r.msg);
  X.offer(ib, 'Orc', true); r = X.extract(ib, true); assert.ok(/IRON VANGUARD/.test(r.msg) && X.UNITS.ironbody.includes(r.name), r.msg);
  c = ctx(dr); await reg.get('army').fn(c); assert.match(c.out[0], /DRAGON HOST/);
});

test('Domain Expansion activates, boosts attacks, and is listed as a combat command', () => {
  const u = db.getUser('2349100000099@s.whatsapp.net', 'Domain Hunter'); u.level = 100; HU.of(u);
  assert.ok(C.startHunt(u, 'pve').ok); const f = C.fightOf(u), me = f.p.find(x => x.uid === u.id); me.mp = 100;
  const r = C.act(u, 'domain'); assert.ok(r.ok, r.text); assert.ok(me.st.domain > 0); assert.equal(me.cd.domain, 6);
  assert.ok(reg.has('domain')); assert.ok(reg.has('domainexpansion'));
});
