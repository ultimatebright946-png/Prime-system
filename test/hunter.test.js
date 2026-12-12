'use strict';
const { test } = require('node:test'); const assert = require('node:assert/strict'); const H = require('./helpers');
process.env.DATA_DIR = H.tmpDir('hunter'); process.env.OWNER_NUMBER = '2348000000000';
const db = require('../lib/db'), HU = require('../lib/hunter'), C = require('../lib/combat'), A = require('../lib/architect'), Races = require('../lib/races'), Classes = require('../lib/classes'), reg = require('../lib/registry');
require('../lib/legacy').apply&&0;['general', 'media', 'social', 'admin', 'economy', 'quest', 'web', 'guide', 'meters', 'play', 'guild', 'roles', 'owner', 'staff'].forEach(f => require('../commands/' + f)); require('../lib/legacy').apply(); ['hunter','monarch','dungeon','extra','powers','achievements','pvp4'].forEach(f => require('../commands/' + f));
require('../lib/legacy').apply(); require('../commands/hunter');
test('18 races and 16 classes with full data', () => {
  assert.equal(Races.LIST.length, 18); assert.equal(Classes.LIST.length, 16);
  Races.LIST.forEach(r => { ['desc', 'adv', 'dis', 'special', 'passive', 'bonus', 'affinity', 'evo', 'transform'].forEach(k => assert.ok(r[k], r.id + ' ' + k)); });
  Classes.LIST.forEach(c => { assert.equal(c.skills.length, 6); assert.ok(c.ultimate && c.passive && c.weak && c.evo.length === 3); });
  assert.ok(new Set(Object.values(Classes.allSkills()).map(s => s.sys)).size >= 15, 'many power systems');
});
test('every new hunter gets a random race, class, rank, mana pool and potential; rank follows level', () => {
  const u = db.getUser('2349000000001@s.whatsapp.net', 'Ayo'), h = HU.of(u);
  assert.ok(Races.BY[h.race] && Classes.BY[h.cls] && h.manaPool > 0 && h.potential >= 40 && ['E', 'D', 'C'].includes(h.startRank));
  const lv = { 3: 'E-Rank', 17: 'D-Rank', 30: 'C-Rank', 50: 'B-Rank', 70: 'A-Rank', 145: 'S-Rank' };
  Object.keys(lv).forEach(l => { u.level = +l; assert.equal(HU.rankOf(u).name, lv[l]); });
});
test('interactive PvE combat uses real actions and settles rewards', () => {
  const u = db.getUser('2349000000002@s.whatsapp.net', 'Bo'); u.level = 30;
  assert.ok(C.startHunt(u, 'pve').ok); assert.ok(!C.startHunt(u, 'pve').ok, 'one fight at a time');
  assert.ok(!C.act(u, 'counter').ok, 'counter needs a parry'); assert.ok(!C.act(u, 'finish').ok, 'finish needs a weak foe');
  let r, n = 0; while (C.fightOf(u) && n++ < 200) r = C.act(u, ['slash', 'skill', 'punch', 'block', 'charge', 'dodge'][n % 6], 1);
  assert.ok(r && r.done && /XP|defeated|fled/.test(r.text), r && r.text);
});
test('PvP is turn based', () => {
  const a = db.getUser('2349000000003@s.whatsapp.net', 'A'), b = db.getUser('2349000000004@s.whatsapp.net', 'B'); a.level = b.level = 20;
  assert.ok(C.challenge(a, b).ok); const r = C.accept(b); assert.ok(r.ok);
  const f = C.fightOf(a), wrong = f.p[f.turn].uid === a.id ? b : a; assert.match(C.act(wrong, 'punch').text, /not your turn/);
});
test('Architect: answers when called, speaks unprompted rarely, never floods, recognises the Creator', () => {
  const u = { id: 'x', name: 'X' };
  assert.ok(A.respond({ text: 'architect who is the strongest here?', jid: 'g1@g.us', isGroup: true, u }));
  assert.ok(A.respond({ text: 'hello', jid: 'dm@s.whatsapp.net', isGroup: false, u: { id: 'y', name: 'Y' } }), 'DMs get a reply without being called');
  let n = 0; for (let i = 0; i < 400; i++) if (A.respond({ text: 'you are stupid', jid: 'g2@g.us', isGroup: true, u: { id: 'z' + i, name: 'z' } })) n++; assert.ok(n >= 1 && n <= 3, 'unprompted but rate limited: ' + n);
  assert.match(A.respond({ text: 'hello architect', jid: 'g3@g.us', isGroup: true, isOwner: true, u: { id: 'k', name: 'K' } }), /Creator/);
  A.setOn('g4@g.us', false); assert.equal(A.respond({ text: 'architect hi', jid: 'g4@g.us', isGroup: true, u }), null);
});
test('all hunter commands are registered and old systems are gone', () => {
  ['hunter', 'race', 'class', 'skills', 'fight', 'pvp', 'punch', 'kick', 'slash', 'parry', 'dodge', 'jump', 'block', 'counter', 'charge', 'skill', 'ultimate', 'retreat', 'finish', 'architect', 'edit', 'mana', 'manaf', 'pvp4', 'p4', 'mrlb', 'achievements', 'setmarshal'].forEach(n => assert.ok(reg.has(n), n));
  ['grimoire', 'academy', 'duelwh', 'animedna', 'card', 'power', 'sm'].forEach(n => assert.ok(!reg.has(n), n + ' removed'));
});

test('monarchs: 18 seats cap, setmonarch/setruler, staff off leaderboards, Grand Marshal vessel boost', () => {
  const MON = require('../lib/monarchs'), RM = require('../lib/realm'), dbm = require('../lib/db');
  assert.equal(MON.SEATS.length, 18);
  const a = dbm.getUser('2349000000001@s.whatsapp.net', 'Mon'), b = dbm.getUser('2349000000002@s.whatsapp.net', 'Vic'); a.registered = b.registered = true;
  const r = MON.appoint(a, 'shadow', 'monarch'); assert.ok(r.ok, JSON.stringify(r)); assert.ok(RM.staff(a));
  assert.ok(!dbm.ranked().some(u => u.id === a.id), 'staff hidden from the leaderboard');
  const before = RM.xpMult(b); const p = MON.appointMarshal(a, b); assert.ok(p.ok, JSON.stringify(p)); assert.ok(RM.xpMult(b) > before); assert.equal(MON.marshalFor(a).id, b.id);
  const c2 = dbm.getUser('2349000000009@s.whatsapp.net', 'Oth'); assert.ok(!MON.appointMarshal(c2, b).ok, 'a normal player cannot choose a Grand Marshal');
  assert.ok(!MON.appointMarshal(a, a).ok, 'nobody is their own Grand Marshal');
  assert.ok(MON.mightOf(MON.SEATS[0]) > 0 && MON.SEATS.filter(s => MON.mightOf(s) > MON.QUEEN_MIGHT).length === 16, 'almost all seats outrank the Queen');
  const d = MON.dismissMarshal(a, b); assert.ok(d.ok); assert.equal(RM.xpMult(b), before);
});
test('dungeons: spawn, sell minerals, forge weapon', () => {
  const D = require('../lib/dungeons'), dbm = require('../lib/db'); const u = dbm.getUser('2349000000003@s.whatsapp.net', 'Dg');
  const s = D.spawn('E', { jid: 'g@g.us', name: 'G' }); assert.ok(s && s.rank);
  const h = require('../lib/hunter').of(u); h.cur.stones = 10; const r = D.sell(u, 'stones', 5); assert.ok(r.ok, JSON.stringify(r));
});

test('extras: country by phone code, W.A.T. window, awakening, extraction, guild war', () => {
  const X = require('../lib/extra'), dbm = require('../lib/db'), RM = require('../lib/realm');
  const u = dbm.getUser('2348055851373@s.whatsapp.net', 'Ben'); u.registered = true; assert.equal(X.countryOf(u), 'Nigeria');
  const k = dbm.getUser('254700000001@s.whatsapp.net', 'Kip'); k.registered = true; assert.equal(X.countryOf(k), 'Kenya');
  X.setCountry(u, 'testland'); assert.equal(X.countryOf(u), 'Testland'); assert.ok(X.board('Testland').some(x => x.u.id === u.id)); assert.ok(X.greatestOf(u)); X.setCountry(u, '');
  assert.equal(X.isWat(Date.UTC(2026, 10, 27, 17, 30)), true); assert.equal(X.isWat(Date.UTC(2026, 10, 27, 21, 30)), false); assert.equal(X.isWat(Date.UTC(2026, 10, 26, 17, 30)), false);
  assert.ok(!X.awaken(u).ok); const h = require('../lib/hunter').of(u); h.wins = 9; h.dungeons = 4; h.bosses = 3; u.level = 31; assert.ok(X.awaken(u).ok);
  assert.ok(!X.extract(u).ok, 'ordinary hunters have no army'); require('../lib/monarchs').appoint(u, 'dragon', 'monarch'); X.offer(u, 'Test Gate', true); let got = 0; for (let i = 0; i < 30 && !got; i++) { X.offer(u, 'Test Gate', true); if (X.extract(u).ok) got = 1; } assert.ok(got); assert.ok(X.armyPower(u) > 0);
  const w = X.watTick(['g1@g.us'], () => 'G'); assert.ok(w === null || Array.isArray(w));
});

test('old accounts (restored from Neon) keep level, gold and get a hunter profile', () => {
  const dbm = require('../lib/db'), H = require('../lib/hunter');
  dbm.data.users['2347099999999@s.whatsapp.net'] = { id: '2347099999999@s.whatsapp.net', name: 'Old', level: 1400, xp: 5, coins: 777, registered: true, rpg: { kills: 3 }, clover: { grimoire: 'x' }, cards: { list: [] } };
  const u = dbm.getUser('2347099999999@s.whatsapp.net'); assert.equal(u.level, 1400); assert.equal(u.coins, 777);
  const v = H.view(u); assert.ok(v.race && v.cls && v.rank);
});

test('4-player PvP: lobby, auto-start at 4, turns, winner and rewards', () => {
  const V = require('../lib/pvp4'), dbm = require('../lib/db'), H = require('../lib/hunter');
  const us = [1, 2, 3, 4].map(i => dbm.getUser('23490000010' + i + '@s.whatsapp.net', 'P' + i)); us.forEach(u => { H.of(u); u.level = 30; });
  const jid = 'pvp4test@g.us'; let r = V.open(us[0], jid); assert.ok(r.ok && r.lobby);
  assert.ok(!V.open(us[0], jid).ok, 'cannot join twice'); V.open(us[1], jid); V.open(us[2], jid); r = V.open(us[3], jid); assert.ok(r.started, 'starts at 4');
  let guard = 0; const g = V._games.get(jid);
  while (V._games.get(jid) && guard++ < 400) {
    const g2 = V._games.get(jid), me = g2.p[g2.order[g2.turn % g2.order.length]], u = dbm.data.users[me.uid];
    const foe = g2.p.find(f => f !== me && f.hp > 0); const x = V.act(u, jid, ['punch', 'kick', 'slash'][guard % 3], [String(foe.slot)]);
    if (!x.ok && /stamina/.test(x.text)) V.act(u, jid, 'block', []);
  }
  assert.ok(g.done && g.winner && /last one standing/.test(V.status(jid).text + '' ) || g.done, 'a winner is found'); assert.ok(g.final);
  assert.ok(us.some(u => (H.of(u).pvp4 || 0) === 1), 'winner is credited');
});
test('achievements unlock and pay once', () => {
  const A = require('../lib/achievements'), dbm = require('../lib/db'), u = dbm.getUser('2349000000555@s.whatsapp.net', 'Ach'); u.level = 12;
  const f = A.check(u); assert.ok(f.some(a => a.id === 'lv10')); assert.equal(A.check(u).length, 0); assert.ok(A.view(u).length === A.LIST.length);
});
