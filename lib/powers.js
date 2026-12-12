'use strict';
// Signature powers of the 18 Monarchs and Rulers. Each power belongs to ONE seat: only its holder (or the Creator) may use it.
// A power is a real combat action inside a fight (.fight / .survival / .pvp). Some also work out of combat (heal / shield / summon).
const db = require('./db'), MON = require('./monarchs');
const slug = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
// archetypes: S strike, D drain, H heal, W ward+strike, X status+strike, U ultimate
const ARCH = {
  S: { pct: 0.16, mp: 20, cd: 3 }, D: { pct: 0.14, drain: 1, mp: 26, cd: 4 }, H: { heal: 0.3, mp: 24, cd: 5 },
  W: { shield: 0.25, pct: 0.1, mp: 24, cd: 4 }, X: { pct: 0.1, mp: 22, cd: 4 }, U: { pct: 0.42, mp: 70, cd: 8 },
};
// seat id -> [archetype x3 for its three abilities, archetype of the ultimate], status for X, ultimate name, line
const TABLE = {
  beast: ['SDH', 'Primal Rampage', 'bleed', 'Golden claws rend the air.'], insect: ['XSW', 'Swarm of a Thousand Wings', 'poison', 'The hive answers.'],
  frost: ['XSW', 'Frozen Heart Eternal', 'freeze', 'The air turns to glass.'], plague: ['XDS', 'Black Plague Bloom', 'poison', 'A sickly green mist spreads.'],
  ironbody: ['WSW', 'Fortress of Iron Will', 'stun', 'Steel answers steel.'], transfiguration: ['SXD', 'Thousand Faces', 'bleed', 'A thousand faces smile at once.'],
  whiteflame: ['SSX', 'White Flame Cataclysm', 'burn', 'White fire swallows the field.'], dragon: ['XSS', "Dragon Emperor's Wrath", 'burn', 'The dragons bow.'],
  shadow: ['DXS', "Sovereign's Rule", 'bleed', 'Shadows rise at his command.'],
  death: ['DXS', "Reaper's Final Hour", 'bleed', 'The bell tolls once.'], light: ['SSH', 'Rain of the Phantom Light', 'burn', 'A thousand phantom blades of light fall.'],
  harvest: ['DXH', 'Harvest of Ruin', 'poison', 'The field is reaped.'], time: ['XHS', 'Chronos Collapse', 'freeze', 'Time stutters and breaks.'],
  gravity: ['XSS', 'Singularity Crush', 'stun', 'The world grows heavy.'], dreams: ['XWH', 'Eternal Nightmare', 'stun', 'The dream will not end.'],
  tides: ['SHD', 'Tsunami of the Deep', 'freeze', 'The sea stands up.'], thunder: ['SXX', 'Heavens Thunder Fall', 'stun', 'The sky splits.'],
  silence: ['XSW', 'Absolute Silence', 'stun', 'Nothing makes a sound.'],
};
const POWERS = [];
MON.SEATS.forEach(seat => {
  const t = TABLE[seat.id]; if (!t) return;
  const names = seat.abilities.concat([t[1]]), codes = t[0].split('').concat(['U']);
  names.forEach((name, i) => {
    const a = ARCH[codes[i]]; POWERS.push(Object.assign({ id: seat.id + '_' + slug(name), slug: slug(name), name, seat: seat.id, ult: i === 3, status: codes[i] === 'X' || codes[i] === 'U' ? t[2] : null, line: t[3] }, a));
  });
});
const byName = q => { q = slug(q); return POWERS.find(p => p.slug === q) || (q.length > 3 && POWERS.find(p => p.slug.indexOf(q) > -1)) || null; };
const seatOf = id => MON.SEATS.find(s => s.id === id);
const minePowers = u => { const s = MON.seatOf(u); return s ? POWERS.filter(p => p.seat === s.id) : []; };
// Who may use this power: the seat holder, or the Creator.
function canUse(u, p, isCreator) { if (isCreator) return true; const s = MON.seatOf(u); return !!(s && s.id === p.seat); }
function denied(p) { const s = seatOf(p.seat); return '🔒 *' + p.name + '* belongs to the *' + s.title + '* (' + s.name + '). Only the ' + s.title + ' can use it.'; }
module.exports = { POWERS, byName, seatOf, minePowers, canUse, denied, slug };
