'use strict';
// Hunter profile: random race, class, starting rank, mana pool, affinity, potential. Rank is enforced by level.
const db = require('./db');
const Races = require('./races'), Classes = require('./classes');
const RANKS = [ { id: 'U', name: 'Unawakened', lvl: 0 }, { id: 'E', name: 'E-Rank', lvl: 3 }, { id: 'D', name: 'D-Rank', lvl: 17 }, { id: 'C', name: 'C-Rank', lvl: 30 }, { id: 'B', name: 'B-Rank', lvl: 50 }, { id: 'A', name: 'A-Rank', lvl: 70 }, { id: 'S', name: 'S-Rank', lvl: 145 } ];
const VESSEL_LEVEL = 170;
const AFFINITIES = require('./affinities').NAMES;
const rankOf = u => { let r = RANKS[0]; RANKS.forEach(x => { if ((u.level || 1) >= x.lvl) r = x; }); return r; };
const isCreator = u => require('./roles').isOwner(u);
const isMonarch = u => !!(u && u.mod === true) && !isCreator(u);
const isVessel = u => require('./realm').isVessel(u);
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
function startRank() { const x = Math.random(); return x < 0.6 ? 'E' : x < 0.88 ? 'D' : 'C'; }
function create(u) {
  const race = Races.pick(), cls = Classes.pick(), r = startRank(), rk = RANKS.find(x => x.id === r);
  const bias = race.bonus.manaMul || 1;
  const h = u.hunter = { v: 1, race: race.id, cls: cls.id, startRank: r, affinity: race.affinity === 'Neutral' ? AFFINITIES[rnd(0, AFFINITIES.length - 1)] : race.affinity,
    manaPool: Math.round((300 + rnd(0, 700)) * bias), potential: rnd(40, 100), attr: { str: 5 + rnd(0, 4), agi: 5 + rnd(0, 4), int: 5 + rnd(0, 4), vit: 5 + rnd(0, 4), def: 4 + rnd(0, 3), eva: 3 + rnd(0, 3) },
    skills: {}, abilities: race.special.slice(0, 2), kills: 0, wins: 0, losses: 0, dungeons: 0, bosses: 0, pvp: 0, titles: [], bonus: {}, cur: { stones: 25, tokens: 2, crystals: 0 }, at: Date.now() };
  if ((u.level || 1) <= 1 && !u.registeredFixed) { u.level = rk.lvl; u.xp = 0; u.xpNeeded = db.xpFor(u.level); }   // new hunters start at their random rank
  db.save(); return h;
}
const of = u => (u.hunter && u.hunter.v ? u.hunter : create(u));
const race = u => Races.BY[of(u).race], cls = u => Classes.BY[of(u).cls];
function stats(u) {
  const h = of(u), ra = Races.BY[h.race], cl = Classes.BY[h.cls], L = u.level || 1, b = ra.bonus, a = h.attr, gb = h.bonus || {};
  const pot = 1 + h.potential / 400, g = k => (a[k] || 0) + (b[k] || 0) + ((cl.bias || {})[k] || 0) + (gb[k] || 0);
  const mon = isMonarch(u) || isCreator(u), vs = isVessel(u);
  const s = { str: Math.round((g('str') + L * 1.3) * pot), agi: Math.round((g('agi') + L * 1.1) * pot), int: Math.round((g('int') + L * 1.3) * pot), vit: Math.round((g('vit') + L * 1.2) * pot), def: Math.round((g('def') + L * 0.9) * pot), eva: Math.round(g('eva') + L * 0.25) };
  const ap = (require('./extra').seatFor(u) ? (h.shadows || []) : []).reduce((x, y) => x + y.power, 0); if (ap) { s.str += Math.round(ap * 0.1); s.def += Math.round(ap * 0.05); }
  const wp = h.weapon && (h.weapons || []).find(x => x.id === h.weapon); if (wp) { s.str += wp.atk; s.int += Math.round(wp.atk * 0.4); }
  s.maxHp = Math.round((120 + L * 14 + s.vit * 9) * (1 + (b.hpPct || 0) / 100));
  s.maxMp = Math.round((60 + s.int * 5 + L * 4) * (1 + (b.mpPct || 0) / 100 + (cl.id === 'archmage' ? 0.2 : 0)));
  s.crit = 5 + s.agi / 12 + (b.critPct || 0) + (cl.id === 'swordsaint' || cl.id === 'archer' ? (cl.id === 'archer' ? 10 : 8) : 0);
  s.dmgPct = (b.dmgPct || 0) + (gb.dmgPct || 0); s.level = L;
  if (mon || vs) { const m = mon ? 3 : 1.5; s.str *= m; s.int *= m; s.def *= m; s.maxHp *= m; s.maxMp = mon ? 99999 : s.maxMp * 2; s.agi = Math.round(s.agi * (mon ? 2 : 1.3)); s.crit += 10; for (const k of ['str', 'int', 'def', 'maxHp']) s[k] = Math.round(s[k]); }
  return s;
}
// skills a hunter can use: those of their class unlocked by level (monarchs and the Creator have every skill)
function skillList(u) {
  const cl = cls(u), L = u.level || 1, all = (mon(u) ? Object.values(Classes.allSkills()) : cl.skills.concat(cl.ultimate)).concat(require('./affinities').skillsFor(of(u).affinity));
  return all.map(s => Object.assign({}, s, { unlocked: mon(u) || L >= s.lvl, slvl: (of(u).skills[s.id] || 1) }));
}
const mon = u => isMonarch(u) || isCreator(u);
function findSkill(u, q) {
  q = String(q || '').toLowerCase().trim(); if (!q) return null; const l = skillList(u);
  if (/^\d+$/.test(q)) return l[+q - 1] || null;
  return l.find(s => s.id === q || s.name.toLowerCase() === q) || l.find(s => s.name.toLowerCase().indexOf(q) > -1 || s.id.indexOf(q) === 0) || null;
}
function upgradeSkill(u, q) {
  const s = findSkill(u, q); if (!s) return { ok: false, msg: 'Unknown skill. See .skills' };
  if (!s.unlocked) return { ok: false, msg: s.name + ' unlocks at level ' + s.lvl + '.' };
  const h = of(u), lv = h.skills[s.id] || 1; if (lv >= 10) return { ok: false, msg: s.name + ' is already max level (10).' };
  const cost = lv * 5; if ((h.cur.stones || 0) < cost) return { ok: false, msg: 'Upgrading needs ' + cost + ' Mana Stones (you have ' + (h.cur.stones || 0) + ').' };
  h.cur.stones -= cost; h.skills[s.id] = lv + 1; db.save(); return { ok: true, msg: s.name + ' is now level ' + (lv + 1) + ' (+8% power).' };
}
const power = u => { const s = stats(u), h = of(u); return Math.round(s.str + s.int + s.def + s.agi + s.maxHp / 10 + (h.wins || 0) * 3 + (h.kills || 0) + (h.dungeons || 0) * 10 + (h.bosses || 0) * 15 + (h.pvp || 0) * 5 + (h.shadows || []).reduce((x, y) => x + y.power, 0) + RANKS.indexOf(rankOf(u)) * 200); };
function view(u) { const h = of(u), s = stats(u), r = rankOf(u), ra = Races.BY[h.race], cl = Classes.BY[h.cls], M = require('./monarchs'), seat = M.seatOf(u);
  return { race: ra.name, raceIcon: ra.icon, cls: cl.name, clsIcon: cl.icon, rank: isCreator(u) ? 'Creator' : seat ? seat.title : r.name, affinity: h.affinity, manaPool: h.manaPool, potential: h.potential, str: s.str, agi: s.agi, int: s.int, vit: s.vit, def: s.def, sense: s.eva, hp: s.maxHp, mp: s.maxMp, power: power(u), vessel: isVessel(u), seat: seat ? seat.id : null, points: points(u), wins: h.wins, kills: h.kills, pvp: h.pvp, dungeons: h.dungeons, country: h.country || null, cur: h.cur, minerals: h.minerals || {}, weapon: h.weapon || null, weapons: h.weapons || [] }; }
// stat points: 3 per level, spent with .allocate
const points = u => Math.max(0, ((u.level || 1) - 1) * 3 - (of(u).spent || 0));
function allocate(u, stat, n) { const h = of(u); stat = String(stat || '').toLowerCase().replace('sense', 'eva'); if (['str', 'agi', 'int', 'vit', 'def', 'eva'].indexOf(stat) === -1) return { ok: false, msg: 'Stats: str, agi, int, vit, def, sense.' }; n = Math.floor(Number(n) || 1); if (n < 1) return { ok: false, msg: 'Enter a positive number.' }; if (n > points(u)) return { ok: false, msg: 'You only have ' + points(u) + ' stat points.' }; h.attr[stat] = (h.attr[stat] || 0) + n; h.spent = (h.spent || 0) + n; require('./db').save(); return { ok: true, msg: '+' + n + ' ' + stat.toUpperCase() + '. Points left: ' + points(u) }; }
module.exports = { view, points, allocate, RANKS, VESSEL_LEVEL, AFFINITIES, rankOf, of, race, cls, stats, skillList, findSkill, upgradeSkill, power, isCreator, isMonarch, isVessel, create, mon };
