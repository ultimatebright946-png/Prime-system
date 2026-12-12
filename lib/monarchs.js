'use strict';
// The 18 Monarchs and Rulers. They are the moderators: absolute authority in the game, never on the leaderboards.
// fx = what their personal authority command does to a target: lock (silence for 2 min), curse (-10% XP), bless (double XP 10 min), heal (revive + full HP).
const db = require('./db'), realm = require('./realm');
const M = (id, kind, title, name, personality, aura, abilities, army, authority, cmd, fx) => ({ id, kind, title, name, personality, aura, abilities, army, authority, cmd, fx });
const SEATS = [
  M('beast', 'monarch', 'Beast Monarch', 'Rakan', 'Proud, savage, loyal to the strong', 'Golden wild aura', ['Feral Roar', 'Fang Storm', 'Primal Regeneration'], { name: 'The Fang Legion', units: 'wolves, drakes and beast warriors' }, 'Command of all beasts', 'beastroar', 'bless'),
  M('insect', 'monarch', 'Insect Monarch', 'Querehsha', 'Cold, patient, hive-minded', 'Emerald hive aura', ['Venom Swarm', 'Carapace', 'Hive Mind'], { name: 'The Endless Swarm', units: 'giant ants and wasps' }, 'Rule of the hive', 'swarmcall', 'curse'),
  M('frost', 'monarch', 'Frost Monarch', 'Sillad', 'Calm, cruel, perfectly composed', 'Pale blue frost aura', ['Absolute Zero', 'Glacier Spear', 'Frozen Domain'], { name: 'The Frozen Court', units: 'ice giants and snow wraiths' }, 'Dominion over ice', 'frostbind', 'lock'),
  M('plague', 'monarch', 'Plague Monarch', 'Ennio', 'Sly, giggling, patient', 'Sickly green mist', ['Blight Cloud', 'Rot Touch', 'Pestilence'], { name: 'The Rotting Host', units: 'plague rats and carrion fiends' }, 'Dominion over disease', 'plaguetouch', 'curse'),
  M('ironbody', 'monarch', 'Iron Body Monarch', 'Tarnak', 'Stubborn, honourable, immovable', 'Grey steel aura', ['Adamant Skin', 'Titan Fist', 'Unbreakable'], { name: 'The Iron Vanguard', units: 'steel golems and war giants' }, 'Dominion over metal', 'ironwill', 'bless'),
  M('transfiguration', 'monarch', 'Transfiguration Monarch', 'Yogumunt', 'Greedy, cunning, merciless', 'Violet shifting aura', ['Shapeshift', 'Mimic Strike', 'False Faces'], { name: 'The Many Faces', units: 'shapeshifters and mimics' }, 'Dominion over form', 'transfigure', 'lock'),
  M('whiteflame', 'monarch', 'White Flames Monarch', 'Baran', 'Furious, arrogant, relentless', 'White-hot flame aura', ['Pale Inferno', 'Flame Lash', 'Ash Storm'], { name: 'The Ashen Horde', units: 'demon flame knights' }, 'Dominion over white fire', 'whiteflame', 'curse'),
  M('dragon', 'monarch', 'Dragon Monarch', 'Antares', 'Overwhelming, ancient, contemptuous', 'Crimson dragon aura', ['Dragon Fear', 'Annihilation Breath', 'Wing Storm'], { name: 'The Dragon Host', units: 'dragons and wyverns' }, 'Dominion over dragons', 'dragonfear', 'bless'),
  M('shadow', 'monarch', 'Shadow Monarch', 'Ashborn', 'Calm, lonely, absolutely sure of himself', 'Violet shadow aura', ['Shadow Extraction', 'Domain of the Monarch', 'Arise'], { name: 'The Shadow Army', units: 'shadow soldiers, knights and marshals' }, 'Dominion over the dead', 'arise', 'heal'),
  M('death', 'ruler', 'Ruler of Death', 'Thanatos Vael', 'Quiet, patient, final', 'Black mourning aura', ['Reaper Touch', 'Grave Call', 'Last Breath'], { name: 'The Pale Procession', units: 'wraiths and reapers' }, 'Authority over death', 'deathgrip', 'curse'),
  M('light', 'ruler', 'Ruler of Light', 'Seraphine Auriel', 'Radiant, stern, forgiving to the loyal', 'Golden halo aura', ['Holy Radiance', 'Sun Lance', 'Mending Light'], { name: 'The Radiant Host', units: 'angels and light knights' }, 'Authority over light', 'radiance', 'heal'),
  M('harvest', 'ruler', 'Ruler of Harvest', 'Demeter Oakhart', 'Warm, shrewd, generous to the diligent', 'Amber grain aura', ['Bountiful Reap', 'Thorn Field', 'Rich Soil'], { name: 'The Harvest Guard', units: 'treants and field spirits' }, 'Authority over bounty', 'bountyharvest', 'bless'),
  M('time', 'ruler', 'Ruler of Time', 'Chronos Veil', 'Patient, cryptic, never early or late', 'Silver clock-hand aura', ['Time Stop', 'Rewind', 'Haste'], { name: 'The Hourglass Legion', units: 'clockwork knights' }, 'Authority over time', 'timestop', 'lock'),
  M('gravity', 'ruler', 'Ruler of Gravity', 'Graviel Hass', 'Heavy, blunt, immovable', 'Dense indigo aura', ['Gravity Well', 'Crushing Weight', 'Weightless'], { name: 'The Heavy Ones', units: 'stone giants and star-iron golems' }, 'Authority over weight', 'gravitycrush', 'lock'),
  M('dreams', 'ruler', 'Ruler of Dreams', 'Morphea Nox', 'Dreamy, playful, unsettling', 'Soft lilac haze', ['Nightmare', 'Dream Veil', 'Lullaby'], { name: 'The Sleepwalkers', units: 'dream beasts and night hags' }, 'Authority over sleep', 'dreamveil', 'lock'),
  M('tides', 'ruler', 'Ruler of Tides', 'Nerida Kai', 'Moody, generous, impossible to stop', 'Deep teal wave aura', ['Tidal Wave', 'Healing Spring', 'Undertow'], { name: 'The Tide Court', units: 'sea serpents and leviathans' }, 'Authority over water', 'tidecall', 'heal'),
  M('thunder', 'ruler', 'Ruler of Thunder', 'Raijin Voss', 'Loud, impatient, brilliant', 'Crackling white-blue aura', ['Thunderfall', 'Chain Storm', 'Static Field'], { name: 'The Storm Riders', units: 'storm hawks and lightning drakes' }, 'Authority over lightning', 'thunderfall', 'curse'),
  M('silence', 'ruler', 'Ruler of Silence', 'Hush Valen', 'Still, watchful, speaks once', 'Muted grey aura', ['Hush', 'Void Step', 'Mute'], { name: 'The Quiet Ones', units: 'silent assassins' }, 'Authority over sound', 'hush', 'lock'),
];
const slug = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
const find = (q, kind) => { q = slug(q); if (!q) return null; return SEATS.filter(s => !kind || s.kind === kind).find(s => s.id === q || slug(s.title) === q || slug(s.name) === q) || SEATS.filter(s => !kind || s.kind === kind).find(s => slug(s.title).indexOf(q) > -1 || slug(s.name).indexOf(q) > -1 || s.id.indexOf(q) === 0) || null; };
const seatOf = u => (u && u.hunter && u.hunter.seat && SEATS.find(s => s.id === u.hunter.seat)) || null;
const holders = () => Object.values(db.data.users).filter(u => seatOf(u));
const holderOf = id => holders().find(u => u.hunter.seat === id) || null;
const free = kind => SEATS.filter(s => (!kind || s.kind === kind) && !holderOf(s.id));
function appoint(target, query, kind) {
  const H = require('./hunter'); H.of(target);
  if (seatOf(target)) return { ok: false, msg: target.name + ' already holds the seat of ' + seatOf(target).title + '.' };
  let seat = query ? find(query, kind) : free(kind)[0];
  if (query && !seat) return { ok: false, msg: 'Unknown title. ' + (kind === 'ruler' ? 'Rulers' : kind === 'monarch' ? 'Monarchs' : 'Titles') + ': ' + SEATS.filter(s => !kind || s.kind === kind).map(s => s.id).join(', ') };
  if (!seat) return { ok: false, msg: 'All ' + (kind || '18') + ' seats are taken. Dismiss someone first.' };
  const cur = holderOf(seat.id); if (cur) return { ok: false, msg: seat.title + ' is already held by ' + cur.name + '.' };
  if (holders().length >= 18) return { ok: false, msg: 'There are already 18 Monarchs and Rulers.' };
  const h = target.hunter; h.seat = seat.id; h.prev = { level: target.level, xp: target.xp, coins: target.coins }; target.level = realm.LEVEL_CAP; target.xp = 0; target.xpNeeded = db.xpFor(target.level); target.coins = Math.max(target.coins, 999999999);
  target.mod = true; if (h.vessel && !h.vessel.marshal) delete h.vessel; log('appoint', target, null, seat.title);
  db.save(); return { ok: true, seat, msg: '「SYSTEM NOTIFICATION」\n\n' + seat.title.toUpperCase() + ': ' + seat.name + '\n' + target.name + ' has been seated as the *' + seat.title + '* (' + seat.kind + ').\nAura: ' + seat.aura + '\nThe Creator has spoken.' };
}
function dismiss(target) {
  const s = seatOf(target); if (!s) return null; const h = target.hunter;
  if (h.prev) { target.level = Math.min(h.prev.level || 1, realm.LEVEL_CAP); target.xp = h.prev.xp || 0; target.xpNeeded = db.xpFor(target.level); target.coins = Math.min(target.coins, Math.max(h.prev.coins || 0, 1000)); }
  const gm = marshalOf(s.id); if (gm) { delete gm.hunter.vessel; log('marshal-out', gm, null, s.title); } delete h.seat; delete h.prev; log('dismiss', target, null, s.title); db.save(); return s;
}
// ---------- Grand Marshals: the second in command ----------
// Every Monarch and Ruler (and the Creator) may have ONE Grand Marshal. A Monarch's Grand Marshal is their VESSEL: permanent, x2 XP and +50% attack,
// never on the leaderboards. Only the seat holder chooses their own Grand Marshal; the Creator can choose one for anybody (and for himself).
function log(kind, target, actor, note) { const w = db.data; w.hunterLog = w.hunterLog || []; w.hunterLog.push({ t: Date.now(), k: kind, to: target && target.name, by: actor && actor.name, n: note }); if (w.hunterLog.length > 300) w.hunterLog.shift(); }
const CREATOR_SEAT = { id: 'creator', kind: 'king', title: 'the Creator', name: 'The Creator', aura: 'Absolute aura' };
// who a Grand Marshal serves: a seat id, or 'creator'
const marshalOf = seatId => Object.values(db.data.users).find(u => u.hunter && u.hunter.vessel && u.hunter.vessel.marshal && u.hunter.vessel.seat === seatId) || null;
const marshalFor = u => { if (!u) return null; const s = seatOf(u); if (s) return marshalOf(s.id); try { if (require('./roles').isOwner(u)) return marshalOf('creator'); } catch (e) {} return null; };
const isMarshal = u => !!(u && u.hunter && u.hunter.vessel && u.hunter.vessel.marshal);
function appointMarshal(actor, target, seatId) {
  const creator = (() => { try { return require('./roles').isOwner(actor); } catch (e) { return false; } })();
  let seat;
  if (seatId && seatId !== 'creator') { if (!creator) return { ok: false, msg: 'Only the Creator can choose a Grand Marshal for another seat.' }; seat = SEATS.find(s => s.id === seatId); if (!seat) return { ok: false, msg: 'Unknown seat.' }; }
  else if (seatId === 'creator') { if (!creator) return { ok: false, msg: 'Only the Creator has that seat.' }; seat = CREATOR_SEAT; }
  else seat = seatOf(actor) || (creator ? CREATOR_SEAT : null);
  if (!seat) return { ok: false, msg: 'Only a Monarch, a Ruler or the Creator can choose a Grand Marshal.' };
  if (!target) return { ok: false, msg: 'Tag the player who will be Grand Marshal.' };
  if (target.id === actor.id) return { ok: false, msg: 'You cannot be your own Grand Marshal.' };
  try { if (require('./roles').isOwner(target)) return { ok: false, msg: 'The Creator cannot be a Grand Marshal.' }; } catch (e) {}
  if (seatOf(target) && seat.id !== 'creator' && seatOf(target).id === seat.id) return { ok: false, msg: 'A seat holder cannot be their own Grand Marshal.' };
  if (target.exiled) return { ok: false, msg: 'An exiled player cannot be a Grand Marshal.' };
  const h = require('./hunter').of(target);
  if (h.vessel && h.vessel.marshal) return { ok: false, msg: target.name + ' is already the Grand Marshal of ' + h.vessel.title + '.' };
  const old = seat.id === 'creator' ? marshalOf('creator') : marshalOf(seat.id);
  if (old) { delete old.hunter.vessel; log('marshal-out', old, actor, seat.title); }
  h.vessel = { seat: seat.id, title: seat.title, marshal: true, by: actor.id, at: Date.now(), until: 0 };
  log('marshal', target, actor, seat.title); db.save();
  return { ok: true, seat, old, msg: '「SYSTEM NOTIFICATION」\n\n*' + target.name + '* is now the *Grand Marshal* of ' + (seat.id === 'creator' ? 'the Creator' : 'the *' + seat.title + '* (' + seat.name + ')') + '.\nStatus: VESSEL (permanent)\n⚔️ Attack power +50% · ✨ XP x2 · Their power joins the army in .armywar.' + (old ? '\n' + old.name + ' has been released.' : '') };
}
function dismissMarshal(actor, target) {
  const h = target && target.hunter; if (!h || !h.vessel || !h.vessel.marshal) return { ok: false, msg: (target ? target.name : 'That player') + ' is not a Grand Marshal.' };
  const mine = marshalFor(actor), creator = (() => { try { return require('./roles').isOwner(actor); } catch (e) { return false; } })();
  if (!creator && actor.id !== target.id && !(mine && mine.id === target.id)) return { ok: false, msg: 'Only that Grand Marshal\'s Monarch or the Creator can release them (or they can resign).' };
  const t = h.vessel.title; delete h.vessel; log('marshal-out', target, actor, t); db.save();
  return { ok: true, msg: '「SYSTEM NOTIFICATION」\n\n' + target.name + ' is no longer the Grand Marshal of ' + t + '. The vessel is human again.' };
}
// might (stronger = higher). The Queen stands above only the two weakest seats: almost every Monarch and Ruler is stronger than her.
const MIGHT = { shadow: 100, dragon: 97, light: 95, death: 94, time: 92, gravity: 90, frost: 88, beast: 86, whiteflame: 85, thunder: 83, ironbody: 80, insect: 78, plague: 76, transfiguration: 74, dreams: 72, tides: 70, harvest: 40, silence: 38 };
const QUEEN_MIGHT = 41;
const mightOf = s => (s && MIGHT[s.id]) || 0;
const queenOutranks = u => { const s = seatOf(u); return !!s && mightOf(s) < QUEEN_MIGHT; };
const vessels = () => Object.values(db.data.users).filter(u => realm.isVessel(u));
module.exports = { SEATS, CREATOR_SEAT, find, seatOf, holders, holderOf, free, appoint, dismiss, vessels, log, marshalOf, marshalFor, isMarshal, appointMarshal, dismissMarshal, MIGHT, QUEEN_MIGHT, mightOf, queenOutranks };
