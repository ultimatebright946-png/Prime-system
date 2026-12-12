'use strict';
// Dungeons: E to SS and National Level. They break out at random every 7 hours (and Monarchs/Rulers can open any rank), hunters enter them
// with the interactive combat engine, and clearing one pays XP, gold, Mana Stones and minerals. Minerals + stones can be sold or forged into weapons.
const crypto = require('crypto'), db = require('./db');
const RANKS = [
  { id: 'E', name: 'E-Rank', req: 1, mult: 1.0, floors: 2, price: 3000, xp: 120, gold: 150, stones: 3, env: 'Goblin Cave', boss: 'Goblin Chieftain', mon: ['Goblin Raider', 'Giant Rat', 'Cave Spider'] },
  { id: 'D', name: 'D-Rank', req: 17, mult: 1.15, floors: 3, price: 12000, xp: 400, gold: 500, stones: 6, env: 'Abandoned Mine', boss: 'Stone Golem Lord', mon: ['Orc Brute', 'Rock Lizard', 'Dire Wolf'] },
  { id: 'C', name: 'C-Rank', req: 30, mult: 1.3, floors: 3, price: 40000, xp: 1100, gold: 1400, stones: 12, env: 'Frozen Tundra Gate', boss: 'Ice Bear King', mon: ['Frost Wolf', 'Ice Elf', 'Snow Troll'] },
  { id: 'B', name: 'B-Rank', req: 50, mult: 1.5, floors: 4, price: 120000, xp: 3000, gold: 4000, stones: 25, env: 'Demon Castle Outskirts', boss: 'Demon Knight Commander', mon: ['Armored Knight', 'Imp Mage', 'Shadow Wraith'] },
  { id: 'A', name: 'A-Rank', req: 70, mult: 1.8, floors: 4, price: 350000, xp: 8000, gold: 11000, stones: 50, env: 'Red Gate', boss: 'Blood Drake', mon: ['Magma Drake', 'Venom Naga', 'Lizardman Elite'] },
  { id: 'S', name: 'S-Rank', req: 145, mult: 2.3, floors: 5, price: 1200000, xp: 25000, gold: 35000, stones: 120, env: 'Jeju Island Nest', boss: 'Ant King', mon: ['Giant Ant Soldier', 'Ant Elite', 'Winged Ant'] },
  { id: 'SS', name: 'SS-Rank', req: 170, mult: 3.0, floors: 6, price: 4000000, xp: 80000, gold: 110000, stones: 300, env: 'Double Dungeon', boss: 'Statue of God', mon: ['Stone Guardian', 'Priest of the Idol', 'Idol Knight'] },
  { id: 'N', name: 'NATIONAL LEVEL', req: 170, mult: 4.0, floors: 7, price: 12000000, xp: 250000, gold: 400000, stones: 800, env: 'The Demon Realm Gate', boss: 'Monarch of Destruction', mon: ['Demon Marshal', 'Gate Warden', 'Void Knight'] },
];
const BY = {}; RANKS.forEach(r => { BY[r.id.toLowerCase()] = r; BY[r.name.toLowerCase()] = r; BY[r.id.toLowerCase() + '-rank'] = r; BY.national = BY.n; });
const rankIdx = id => RANKS.findIndex(r => r.id === id);
const MINERALS = { iron: { name: 'Iron Ore', icon: '⛓️', price: 40 }, silver: { name: 'Silver Ore', icon: '🥈', price: 140 }, mythril: { name: 'Mythril', icon: '🔷', price: 600 }, crystal: { name: 'Mana Crystal', icon: '💎', price: 420 }, core: { name: 'Magic Core', icon: '🔮', price: 1500 } };
const STONE_PRICE = 120;
const WEAPONS = [
  { id: 'dagger', name: 'Iron Dagger', rarity: 'Common', atk: 8, cost: { iron: 5, stones: 2 } },
  { id: 'knightkiller', name: 'Knight Killer', rarity: 'Uncommon', atk: 20, cost: { iron: 10, silver: 4, stones: 8 } },
  { id: 'venomfang', name: "Kasaka's Venom Fang", rarity: 'Rare', atk: 45, cost: { silver: 10, crystal: 6, stones: 20 } },
  { id: 'baruka', name: "Baruka's Dagger", rarity: 'Epic', atk: 90, cost: { mythril: 6, crystal: 10, stones: 40 } },
  { id: 'demonking', name: "Demon King's Dagger", rarity: 'Legendary', atk: 160, cost: { mythril: 15, core: 4, stones: 80 } },
  { id: 'avarice', name: 'Orb of Avarice Staff', rarity: 'Mythical', atk: 260, cost: { mythril: 30, core: 10, stones: 150 } },
  { id: 'sovereign', name: "Shadow Sovereign's Blade", rarity: 'Divine', atk: 400, cost: { core: 25, mythril: 40, stones: 300 } },
  { id: 'monarchblade', name: 'Monarch Grade Relic', rarity: 'Monarch Grade', atk: 600, cost: null },
];
const wfind = q => { q = String(q || '').toLowerCase().replace(/[^a-z0-9]/g, ''); return q ? WEAPONS.find(w => w.id === q || w.name.toLowerCase().replace(/[^a-z0-9]/g, '') === q) || WEAPONS.find(w => w.name.toLowerCase().replace(/[^a-z0-9]/g, '').indexOf(q) > -1) : null; };
const W = () => { const w = db.data.world = db.data.world || {}; w.dungeons = w.dungeons || []; return w; };
const find = q => { q = String(q || '').toLowerCase(); return BY[q] || BY[q.replace(/-?rank$/, '')] || null; };
const active = () => { const w = W(), now = Date.now(); w.dungeons = w.dungeons.filter(d => d.expires > now); return w.dungeons; };
const priceOf = r => Math.round(r.price * (0.9 + r.floors * 0.02));
function spawn(rank, where, by, priv) {
  const r = typeof rank === 'string' ? find(rank) : rank; if (!r) return null;
  const d = { id: crypto.randomBytes(2).toString('hex'), rank: r.id, jid: where && where.jid, where: (where && where.name) || 'the world', by: by || 'the System', at: Date.now(), expires: Date.now() + (r.id === 'N' ? 6 : r.id === 'SS' ? 5 : 3) * 3600000, claimed: {}, owner: priv || null };
  W().dungeons.push(d); db.save(); return d;
}
const threat = r => ({ E: 'LOW', D: 'MODERATE', C: 'HIGH', B: 'SEVERE', A: 'CRITICAL', S: 'EXTREME', SS: 'CATASTROPHIC', N: 'EXISTENTIAL' }[r.id]);
function announce(d) { const r = BY[d.rank.toLowerCase()]; return '「DUNGEON BREAK DETECTED」\n\nA new *' + r.name + '* dungeon has appeared: *' + r.env + '*\nLocation: ' + d.where + '\nThreat Level: ' + threat(r) + '\nBoss: ' + r.boss + '\nMinimum level: ' + r.req + '\nTime limit: ' + Math.round((d.expires - d.at) / 3600000) + 'h\nID: ' + d.id + '\n\nEnter with *.enter ' + d.id + '*\nAll nearby hunters are advised to prepare.'; }
function mayEnter(u, d) { const H = require('./hunter'), r = BY[d.rank.toLowerCase()]; if (H.mon(u)) return null; if (d.owner && d.owner !== u.id && !(d.guild && require('./guilds').mine && (require('./guilds').mine(u) || {}).id === d.guild)) return 'This is a private dungeon.'; if (d.claimed[u.id]) return 'You already cleared this dungeon.'; if ((u.level || 1) < r.req) return 'Entry requires level ' + r.req + ' (' + r.name + ').'; return null; }
function rewards(u, d) {
  const r = BY[d.rank.toLowerCase()], rng = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), idx = rankIdx(r.id), min = {};
  min.iron = rng(2, 6) + idx * 2; if (idx >= 1) min.silver = rng(1, 4) + idx; if (idx >= 3) min.crystal = rng(1, 3) + idx - 2; if (idx >= 4) min.mythril = rng(1, 3) + idx - 3; if (idx >= 5) min.core = rng(1, 2) + idx - 5;
  return { xp: Math.round(r.xp * (0.9 + Math.random() * 0.3)), gold: Math.round(r.gold * (0.9 + Math.random() * 0.3)), stones: r.stones + rng(0, Math.ceil(r.stones / 3)), minerals: min };
}
function grant(u, rw) {
  const h = require('./hunter').of(u); h.minerals = h.minerals || {}; Object.keys(rw.minerals).forEach(k => { h.minerals[k] = (h.minerals[k] || 0) + rw.minerals[k]; }); h.cur.stones = (h.cur.stones || 0) + rw.stones; h.dungeons = (h.dungeons || 0) + 1; db.save();
}
const mineralText = m => Object.keys(m).filter(k => m[k]).map(k => MINERALS[k].icon + ' ' + m[k] + ' ' + MINERALS[k].name).join(', ') || 'none';
function sell(u, what, n) {
  const h = require('./hunter').of(u); h.minerals = h.minerals || {}; what = String(what || '').toLowerCase();
  if (what === 'all') { let gold = 0; Object.keys(h.minerals).forEach(k => { gold += h.minerals[k] * MINERALS[k].price; h.minerals[k] = 0; }); if (!gold) return { ok: false, msg: 'You have no minerals to sell.' }; db.money(u, gold, 'sell', 'Sold minerals'); db.save(); return { ok: true, msg: '💰 Sold all minerals for ' + gold + ' Gold.' }; }
  const isStone = /^(stone|stones|manastone|manastones|ms)$/.test(what), key = isStone ? 'stones' : Object.keys(MINERALS).find(k => k === what || MINERALS[k].name.toLowerCase().replace(/ /g, '') === what.replace(/ /g, ''));
  if (!key) return { ok: false, msg: 'Sell what? ' + Object.keys(MINERALS).join(', ') + ', stones, or all.' };
  const have = isStone ? (h.cur.stones || 0) : (h.minerals[key] || 0); let q = n === 'all' || !n ? have : Math.floor(Number(n)); if (!(q > 0)) return { ok: false, msg: 'You have none.' }; if (q > have) q = have;
  const gold = q * (isStone ? STONE_PRICE : MINERALS[key].price); if (isStone) h.cur.stones -= q; else h.minerals[key] -= q; db.money(u, gold, 'sell', 'Sold ' + key); db.save(); return { ok: true, msg: '💰 Sold ' + q + ' ' + (isStone ? 'Mana Stones' : MINERALS[key].name) + ' for ' + gold + ' Gold.' };
}
function forge(u, q) {
  const w = wfind(q); if (!w) return { ok: false, msg: 'Unknown weapon. See .weapons' }; if (!w.cost) return { ok: false, msg: 'That relic cannot be forged. Only the System can grant it.' };
  const h = require('./hunter').of(u); h.minerals = h.minerals || {}; h.weapons = h.weapons || [];
  if (h.weapons.some(x => x.id === w.id)) return { ok: false, msg: 'You already own ' + w.name + '.' };
  const lack = Object.keys(w.cost).filter(k => (k === 'stones' ? (h.cur.stones || 0) : (h.minerals[k] || 0)) < w.cost[k]);
  if (lack.length) return { ok: false, msg: 'Missing: ' + lack.map(k => (k === 'stones' ? 'Mana Stones' : MINERALS[k].name) + ' ' + (k === 'stones' ? (h.cur.stones || 0) : (h.minerals[k] || 0)) + '/' + w.cost[k]).join(', ') };
  Object.keys(w.cost).forEach(k => { if (k === 'stones') h.cur.stones -= w.cost[k]; else h.minerals[k] -= w.cost[k]; });
  h.weapons.push({ id: w.id, name: w.name, rarity: w.rarity, atk: w.atk }); if (!h.weapon || (h.weapons.find(x => x.id === h.weapon) || { atk: 0 }).atk < w.atk) h.weapon = w.id; db.save();
  return { ok: true, msg: '⚒️ The System forged *' + w.name + '* [' + w.rarity + '] (+' + w.atk + ' attack) and equipped it.' };
}
function equip(u, q) { const h = require('./hunter').of(u), w = (h.weapons || []).find(x => x.id === (wfind(q) || {}).id); if (!w) return { ok: false, msg: 'You do not own that weapon. See .weapons' }; h.weapon = w.id; db.save(); return { ok: true, msg: '🗡️ Equipped *' + w.name + '* (+' + w.atk + ' attack).' }; }
// every 7 hours a dungeon breaks out in a random group the Architect is in
const EVERY = () => Number(process.env.DUNGEON_HOURS || 7) * 3600000;
function tick(groups, nameOf) {
  const w = W(), now = Date.now(); active(); if (!w.nextSpawn) { w.nextSpawn = now + EVERY(); db.save(); return null; }
  if (now < w.nextSpawn || !groups.length) return null;
  w.nextSpawn = now + EVERY(); const roll = Math.random() * 100, pick = roll < 35 ? 'E' : roll < 60 ? 'D' : roll < 78 ? 'C' : roll < 90 ? 'B' : roll < 96 ? 'A' : roll < 99 ? 'S' : 'SS';
  const jid = groups[Math.floor(Math.random() * groups.length)], d = spawn(pick, { jid, name: (nameOf && nameOf(jid)) || 'this group' }, 'the System'); return d ? { d, jid, text: announce(d) } : null;
}
module.exports = { RANKS, BY, MINERALS, WEAPONS, STONE_PRICE, find, rankIdx, active, spawn, announce, mayEnter, rewards, grant, mineralText, sell, forge, equip, wfind, priceOf, tick, threat };
