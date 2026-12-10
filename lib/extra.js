'use strict';
// Hunter Association (by country), W.A.T. Friday event, awakening quests, shadow army.
const db = require('./db'), H = require('./hunter');
const W = () => (db.data.world = db.data.world || {});
// ---------- countries by phone calling code (longest prefix wins) ----------
const CODES = { '1': 'United States / Canada', '7': 'Russia', '20': 'Egypt', '27': 'South Africa', '30': 'Greece', '31': 'Netherlands', '32': 'Belgium', '33': 'France', '34': 'Spain', '39': 'Italy', '40': 'Romania', '41': 'Switzerland', '43': 'Austria', '44': 'United Kingdom', '45': 'Denmark', '46': 'Sweden', '47': 'Norway', '48': 'Poland', '49': 'Germany', '51': 'Peru', '52': 'Mexico', '53': 'Cuba', '54': 'Argentina', '55': 'Brazil', '56': 'Chile', '57': 'Colombia', '58': 'Venezuela', '60': 'Malaysia', '61': 'Australia', '62': 'Indonesia', '63': 'Philippines', '64': 'New Zealand', '65': 'Singapore', '66': 'Thailand', '81': 'Japan', '82': 'South Korea', '84': 'Vietnam', '86': 'China', '90': 'Turkey', '91': 'India', '92': 'Pakistan', '93': 'Afghanistan', '94': 'Sri Lanka', '95': 'Myanmar', '98': 'Iran', '211': 'South Sudan', '212': 'Morocco', '213': 'Algeria', '216': 'Tunisia', '218': 'Libya', '220': 'Gambia', '221': 'Senegal', '223': 'Mali', '225': 'Ivory Coast', '226': 'Burkina Faso', '227': 'Niger', '228': 'Togo', '229': 'Benin', '230': 'Mauritius', '231': 'Liberia', '232': 'Sierra Leone', '233': 'Ghana', '234': 'Nigeria', '235': 'Chad', '236': 'Central African Republic', '237': 'Cameroon', '238': 'Cape Verde', '240': 'Equatorial Guinea', '241': 'Gabon', '242': 'Congo', '243': 'DR Congo', '244': 'Angola', '249': 'Sudan', '250': 'Rwanda', '251': 'Ethiopia', '252': 'Somalia', '253': 'Djibouti', '254': 'Kenya', '255': 'Tanzania', '256': 'Uganda', '257': 'Burundi', '258': 'Mozambique', '260': 'Zambia', '261': 'Madagascar', '263': 'Zimbabwe', '264': 'Namibia', '265': 'Malawi', '266': 'Lesotho', '267': 'Botswana', '268': 'Eswatini', '351': 'Portugal', '352': 'Luxembourg', '353': 'Ireland', '354': 'Iceland', '358': 'Finland', '380': 'Ukraine', '420': 'Czechia', '852': 'Hong Kong', '880': 'Bangladesh', '886': 'Taiwan', '961': 'Lebanon', '962': 'Jordan', '964': 'Iraq', '966': 'Saudi Arabia', '971': 'United Arab Emirates', '972': 'Israel', '977': 'Nepal' };
function countryOf(u) {
  const h = H.of(u); if (h.country) return h.country;
  const n = String(u.id || '').split('@')[0].replace(/\D/g, '');
  for (let l = 3; l >= 1; l--) { const c = CODES[n.slice(0, l)]; if (c) return c; }
  return 'Unknown';
}
function setCountry(u, name) { const h = H.of(u); name = String(name || '').trim().slice(0, 40); if (!name) { delete h.country; db.save(); return { ok: true, msg: 'Country reset to your phone code: ' + countryOf(u) }; } h.country = name.replace(/\b\w/g, c => c.toUpperCase()); db.save(); return { ok: true, msg: 'Your Hunter Association branch is now ' + h.country + '.' }; }
const pool = () => Object.values(db.data.users).filter(u => (u.registered || u.level > 1) && !require('./realm').staff(u));
function board(country, n) {
  let l = pool().map(u => ({ u, c: countryOf(u), p: H.power(u) })); if (country) { const q = country.toLowerCase(); l = l.filter(x => x.c.toLowerCase().indexOf(q) > -1); }
  return l.sort((a, b) => b.p - a.p).slice(0, n || 10);
}
function branches() { const m = {}; pool().forEach(u => { const c = countryOf(u); (m[c] = m[c] || []).push({ u, p: H.power(u) }); }); return Object.keys(m).map(c => { m[c].sort((a, b) => b.p - a.p); return { country: c, count: m[c].length, greatest: m[c][0].u, power: m[c][0].p }; }).sort((a, b) => b.power - a.power); }
function greatestOf(u) { const c = countryOf(u), b = board(c, 1)[0]; return !!(b && b.u.id === u.id && countryOf(b.u) === c); }
// ---------- W.A.T. Friday: Friday 18:00-21:00 West Africa Time ----------
function wat(now) { const d = new Date((now || Date.now()) + 3600000); return { day: d.getUTCDay(), hour: d.getUTCHours(), key: d.toISOString().slice(0, 10) }; }
const isWat = now => { const t = wat(now); return t.day === 5 && t.hour >= 18 && t.hour < 21; };
function untilWat(now) { now = now || Date.now(); for (let i = 0; i < 8 * 24; i++) { const t = now + i * 3600000; if (isWat(t)) { return Math.max(0, Math.floor(t / 3600000) * 3600000 - now) || 0; } } return 0; }
function watTick(groups, nameOf) {
  const w = W(), t = wat(); if (!isWat() || w.watDone === t.key || !groups.length) return null;
  w.watDone = t.key; w.xpBoost = Date.now() + 3 * 3600000; const D = require('./dungeons'); const out = [];
  groups.forEach((jid, i) => { const d = D.spawn(i % 3 === 0 ? 'S' : 'A', { jid, name: (nameOf && nameOf(jid)) || 'this group' }, 'W.A.T. Friday'); if (d) out.push({ jid, text: '「W.A.T. FRIDAY」\n\nThe gates open tonight. *DOUBLE XP* is active for 3 hours.\n\n' + D.announce(d) }); });
  db.save(); return out;
}
// ---------- awakening quests ----------
const QUESTS = [
  { id: 'a1', t: 'Prove your will: win 5 fights', ok: h => (h.wins || 0) >= 5 }, { id: 'a2', t: 'Enter the gates: clear 3 dungeons', ok: h => (h.dungeons || 0) >= 3 }, { id: 'a3', t: 'Slay a boss: defeat 2 bosses', ok: h => (h.bosses || 0) >= 2 }, { id: 'a4', t: 'Reach level 30', ok: (h, u) => (u.level || 1) >= 30 },
];
function awakening(u) { const h = H.of(u); const st = QUESTS.map(q => ({ q, done: !!q.ok(h, u) })); return { awakened: !!h.awakened, st, ready: st.every(x => x.done) }; }
function awaken(u) { const h = H.of(u), a = awakening(u); if (h.awakened) return { ok: false, msg: 'You have already awakened.' }; if (!a.ready) return { ok: false, msg: 'The trials are not complete. See .awakening.' }; h.awakened = true; h.shadows = h.shadows || []; h.bonus = h.bonus || {}; h.bonus.str = (h.bonus.str || 0) + 10; h.bonus.int = (h.bonus.int || 0) + 10; h.potential = (h.potential || 0) + 25; db.save(); return { ok: true, msg: '「AWAKENING COMPLETE」\n+10 STR, +10 INT, +25 potential. The power of *Extraction* is yours: after clearing a dungeon use *.extract* to raise a shadow. Command them with *.army*.' }; }
// ---------- armies: ONLY Monarchs and Rulers command one, and each has its own kind ----------
const UNITS = {
  shadow: ['Igris', 'Beru', 'Bellion', 'Tusk', 'Iron', 'Tank', 'Kaisel', 'Greed', 'Jima', 'Fangs', 'Kargalgan', 'Baruka'],
  dragon: ['Antares-Spawn', 'Crimson Drake', 'Wyvern Lord', 'Ember Dragon', 'Storm Wyrm', 'Ancient Serpent', 'Bone Dragon', 'Skyrender'],
  beast: ['Rakan Fang', 'Golden Wolf', 'Direclaw', 'Moonmane', 'Blood Tiger', 'Thunder Bear', 'Ashen Panther', 'Wild King'],
  insect: ['Hive Warden', 'Giant Wasp', 'Queen Guard', 'Carapace Lord', 'Venom Mantis', 'Silk Stalker', 'Swarm Captain', 'Drone Titan'],
  frost: ['Ice Giant', 'Snow Wraith', 'Glacier Knight', 'Frostbite Wolf', 'Rime Priest', 'Winter Colossus', 'Hail Archer', 'Pale Sentinel'],
  plague: ['Plague Rat', 'Carrion Fiend', 'Rot Knight', 'Blight Hound', 'Bloat Giant', 'Mist Walker', 'Sickly Priest', 'Pestilent King'],
  ironbody: ['Iron Golem', 'Steel Vanguard', 'Armored Titan', 'Bulwark Knight', 'Adamant Giant', 'Siege Walker', 'Tank Colossus', 'War Anvil'],
  transfiguration: ['Mimic', 'Faceless', 'Doppel Knight', 'Shapeshifter', 'False Priest', 'Chimera', 'Masked Blade', 'Many-Faced Lord'],
  whiteflame: ['Flame Knight', 'Ash Demon', 'Cinder Lord', 'Pale Imp', 'Ember Warden', 'Inferno Brute', 'Blaze Archer', 'Furnace Giant'],
  death: ['Wraith', 'Reaper', 'Grave Knight', 'Pale Mourner', 'Soul Collector', 'Bone Priest', 'Last Breath', 'Hollow King'],
  light: ['Seraph Knight', 'Halo Archer', 'Dawn Guard', 'Radiant Angel', 'Sun Paladin', 'Phantom Blade', 'Lightbringer', 'Archon'],
  harvest: ['Treant', 'Field Spirit', 'Thorn Warden', 'Grain Golem', 'Vine Stalker', 'Scarecrow Knight', 'Bloom Priest', 'Elder Oak'],
  time: ['Clockwork Knight', 'Hourglass Guard', 'Gear Golem', 'Rewind Wraith', 'Minute Hand', 'Pendulum Lord', 'Chrono Archer', 'Eternal Sentinel'],
  gravity: ['Stone Giant', 'Star-Iron Golem', 'Heavy One', 'Weight Walker', 'Anchor Knight', 'Pull Wraith', 'Meteor Brute', 'Core Titan'],
  dreams: ['Dream Beast', 'Night Hag', 'Sleepwalker', 'Lullaby Spirit', 'Nightmare Steed', 'Veil Dancer', 'Fever Knight', 'Dusk Muse'],
  tides: ['Sea Serpent', 'Leviathan', 'Tide Knight', 'Coral Guard', 'Kraken Spawn', 'Wave Dancer', 'Abyss Hunter', 'Storm Mariner'],
  thunder: ['Storm Hawk', 'Lightning Drake', 'Thunder Knight', 'Static Wolf', 'Bolt Archer', 'Tempest Giant', 'Spark Imp', 'Sky Marshal'],
  silence: ['Silent Assassin', 'Void Walker', 'Mute Blade', 'Hush Knight', 'Shade Stalker', 'Quiet Priest', 'Still Wraith', 'Whisper Lord'],
};
// the army belongs to the seat a player holds (the Creator commands the Shadow Army)
function seatFor(u) { const M = require('./monarchs'); const s = M.seatOf(u); if (s) return s; try { if (require('./roles').isOwner(u)) return M.SEATS.find(x => x.id === 'shadow'); } catch (e) {} return null; }
function offer(u, d, boss) { const h = H.of(u); if (!seatFor(u)) return null; h.extractReady = { name: d, boss: !!boss, at: Date.now() }; db.save(); return h.extractReady; }
// the biggest army anybody can ever field is 50 units
const ARMY_MAX = 50;
const armyCap = u => Math.min(ARMY_MAX, 10 + Math.floor((u.level || 1) / 5) + Math.floor((H.of(u).potential || 0) / 40));
function extract(u, force) {
  const s = seatFor(u); if (!s) return { ok: false, msg: 'Only Monarchs and Rulers command armies. The Shadow Monarch has the Shadow Army, the Dragon Monarch the Dragon Host, and so on.' };
  const h = H.of(u), e = h.extractReady; if (!e || Date.now() - e.at > 120000) return { ok: false, msg: 'No fallen enemy to recruit. Clear a dungeon, then use ' + (s.id === 'shadow' ? '.arise' : '.rally') + ' within 2 minutes.' };
  h.extractReady = null; h.shadows = h.shadows || []; h.awakened = true; const cap = armyCap(u);
  if (h.shadows.length >= cap) { db.save(); return { ok: false, msg: 'Your ' + s.army.name + ' is at its limit (' + cap + '). Dismiss one with .army release <n>.' }; }
  const chance = force ? 1 : Math.min(0.95, 0.6 + (u.level || 1) / 400 + (e.boss ? 0.2 : 0));
  if (Math.random() > chance) { db.save(); return { ok: false, msg: '「RECRUITMENT FAILED」\nThe fallen did not answer. (' + Math.round(chance * 100) + '% chance)' }; }
  const pool = UNITS[s.id] || UNITS.shadow, nm = pool.filter(n => !h.shadows.some(x => x.name === n))[0] || s.army.name.split(' ').pop() + ' ' + (h.shadows.length + 1), power = Math.round((u.level || 1) * (e.boss ? 3 : 1.5) + Math.random() * 20);
  h.shadows.push({ name: nm, power, from: e.name }); db.save(); return { ok: true, seat: s, name: nm, power, msg: '「' + s.army.name.toUpperCase() + '」\n*' + nm + '* (power ' + power + ') joins from ' + e.name + '. ' + (s.id === 'shadow' ? '"Arise."' : 'It answers the ' + s.title + '.') };
}
const armyPower = u => { if (!seatFor(u)) return 0; const h = H.of(u); if ((h.shadows || []).length > ARMY_MAX) h.shadows.length = ARMY_MAX; return (h.shadows || []).reduce((a, s) => a + s.power, 0); };
module.exports = { ARMY_MAX, armyCap, CODES, countryOf, setCountry, board, branches, greatestOf, isWat, untilWat, watTick, QUESTS, awakening, awaken, offer, extract, armyPower, seatFor, UNITS };
