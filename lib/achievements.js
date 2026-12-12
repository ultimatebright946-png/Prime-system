'use strict';
// Achievements: unlocked automatically from what a player has done. Each pays a one-time Gold reward.
// State: u.ach = { <id>: timestamp }. Checking is cheap, so it runs after every command and on .achievements.
const db = require('./db');
const lazy = n => require('./' + n);
const A = (id, icon, name, desc, gold, test, prog) => ({ id, icon, name, desc, gold, test, prog });
const hh = u => (u.hunter && u.hunter.v ? u.hunter : {});
const cards = u => { try { return lazy('deck').owned(u); } catch (e) { return []; } };
const army = u => (hh(u).shadows || []).length;
const L = [
  A('lv10', '🌱', 'First Steps', 'Reach level 10', 500, u => u.level >= 10, u => [u.level, 10]),
  A('lv50', '⚔️', 'Veteran', 'Reach level 50 (B-Rank)', 5000, u => u.level >= 50, u => [u.level, 50]),
  A('lv100', '🔥', 'Centurion', 'Reach level 100', 25000, u => u.level >= 100, u => [u.level, 100]),
  A('lv145', '🌟', 'S-Rank Hunter', 'Reach level 145 (S-Rank)', 100000, u => u.level >= 145, u => [u.level, 145]),
  A('lv200', '👑', 'Maximum Power', 'Reach the level cap', 500000, u => u.level >= 200, u => [u.level, 200]),
  A('kill1', '🩸', 'First Blood', 'Defeat your first monster', 300, u => (hh(u).kills || 0) >= 1, u => [hh(u).kills || 0, 1]),
  A('kill100', '💀', 'Slayer', 'Defeat 100 monsters', 10000, u => (hh(u).kills || 0) >= 100, u => [hh(u).kills || 0, 100]),
  A('kill1000', '☠️', 'Butcher of the Gates', 'Defeat 1,000 monsters', 100000, u => (hh(u).kills || 0) >= 1000, u => [hh(u).kills || 0, 1000]),
  A('win25', '🏅', 'Fighter', 'Win 25 battles', 5000, u => (hh(u).wins || 0) >= 25, u => [hh(u).wins || 0, 25]),
  A('win250', '🏆', 'Champion', 'Win 250 battles', 50000, u => (hh(u).wins || 0) >= 250, u => [hh(u).wins || 0, 250]),
  A('dg1', '🌀', 'Gate Crasher', 'Clear a dungeon', 800, u => (hh(u).dungeons || 0) >= 1, u => [hh(u).dungeons || 0, 1]),
  A('dg25', '🕳️', 'Dungeon Diver', 'Clear 25 dungeons', 20000, u => (hh(u).dungeons || 0) >= 25, u => [hh(u).dungeons || 0, 25]),
  A('boss10', '🐉', 'Boss Hunter', 'Defeat 10 bosses', 15000, u => (hh(u).bosses || 0) >= 10, u => [hh(u).bosses || 0, 10]),
  A('pvp1', '🤺', 'Duelist', 'Win a PvP duel', 500, u => (hh(u).pvp || 0) >= 1, u => [hh(u).pvp || 0, 1]),
  A('pvp25', '🗡️', 'Arena Legend', 'Win 25 PvP duels', 30000, u => (hh(u).pvp || 0) >= 25, u => [hh(u).pvp || 0, 25]),
  A('p4first', '⚔️', 'Last One Standing', 'Win a 4-player PvP (.pvp4)', 2500, u => (hh(u).pvp4 || 0) >= 1, u => [hh(u).pvp4 || 0, 1]),
  A('p45', '🥇', 'Free-For-All King', 'Win 5 four-player PvPs', 25000, u => (hh(u).pvp4 || 0) >= 5, u => [hh(u).pvp4 || 0, 5]),
  A('rich', '💰', 'Well Off', 'Hold 100,000 Gold', 2000, u => (u.coins || 0) >= 100000, u => [u.coins || 0, 100000]),
  A('rich2', '💎', 'Tycoon', 'Hold 10,000,000 Gold', 100000, u => (u.coins || 0) >= 10000000 && !require('./realm').staff(u), u => [Math.min(u.coins || 0, 1e7), 1e7]),
  A('card10', '🃏', 'Collector', 'Own 10 different cards', 3000, u => cards(u).length >= 10, u => [cards(u).length, 10]),
  A('card50', '🎴', 'Card Master', 'Own 50 different cards', 40000, u => cards(u).length >= 50, u => [cards(u).length, 50]),
  A('mythic', '🔴', 'Mythic Pull', 'Own a mythic card', 20000, u => cards(u).some(x => x.card.rarity === 'mythic'), u => [cards(u).some(x => x.card.rarity === 'mythic') ? 1 : 0, 1]),
  A('awaken', '🌑', 'Awakened', 'Complete your awakening', 5000, u => !!hh(u).awakened, u => [hh(u).awakened ? 1 : 0, 1]),
  A('meter10', '📡', 'Curious Mind', 'Read 10 meters (.gay .simp .aura ...)', 1000, u => (u.meters || 0) >= 10, u => [u.meters || 0, 10]),
  A('seat', '🜲', 'Seated', 'Become a Monarch or a Ruler', 0, u => !!require('./monarchs').seatOf(u), u => [require('./monarchs').seatOf(u) ? 1 : 0, 1]),
  A('marshal', '🩸', 'Grand Marshal', 'Be chosen as a Grand Marshal', 0, u => require('./monarchs').isMarshal(u), u => [require('./monarchs').isMarshal(u) ? 1 : 0, 1]),
  A('army10', '🌑', 'Rising Army', 'Command 10 units (Monarchs and Rulers)', 0, u => army(u) >= 10, u => [army(u), 10]),
  A('army50', '🏰', 'Full Legion', 'Command the maximum army of 50 units', 0, u => army(u) >= 50, u => [army(u), 50]),
  A('war1', '🚩', 'First War', 'Win an .armywar', 0, u => (hh(u).armyWins || 0) >= 1, u => [hh(u).armyWins || 0, 1]),
  A('war10', '⚔️', 'Warlord', 'Win 10 army wars', 0, u => (hh(u).armyWins || 0) >= 10, u => [hh(u).armyWins || 0, 10]),
];
const BY = {}; L.forEach(a => { BY[a.id] = a; });
const got = u => (u.ach = u.ach || {});
const safe = (f, u) => { try { return !!f(u); } catch (e) { return false; } };
// unlock everything that is now true; returns the newly unlocked ones
function check(u) {
  if (!u || !u.id) return [];
  const mine = got(u), fresh = [];
  L.forEach(a => { if (!mine[a.id] && safe(a.test, u)) { mine[a.id] = Date.now(); fresh.push(a); if (a.gold) { try { if (!require('./realm').staff(u)) db.money(u, a.gold, 'achievement', a.name); } catch (e) {} } } });
  if (fresh.length) db.save(); return fresh;
}
const text = fresh => fresh.map(a => '🏆 *ACHIEVEMENT UNLOCKED*\n' + a.icon + ' *' + a.name + '* — ' + a.desc + (a.gold ? '\n+' + Number(a.gold).toLocaleString('en-US') + ' Gold' : '')).join('\n\n');
function view(u) {
  check(u); const mine = got(u);
  return L.map(a => { if (mine[a.id]) return '✅ ' + a.icon + ' *' + a.name + '* — ' + a.desc; let p = ''; try { const x = a.prog(u); p = ' (' + Math.min(x[0], x[1]).toLocaleString('en-US') + '/' + x[1].toLocaleString('en-US') + ')'; } catch (e) {} return '⬜ ' + a.icon + ' ' + a.name + ' — ' + a.desc + p + (a.gold ? ' · ' + Number(a.gold).toLocaleString('en-US') + 'G' : ''); });
}
module.exports = { LIST: L, BY, check, text, view, count: u => Object.keys(got(u)).length };
