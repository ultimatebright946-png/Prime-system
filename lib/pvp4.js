'use strict';
// 4-player PvP (free for all) in a WhatsApp group. .pvp4 opens a lobby, three more join, and the fight starts when four are in
// (or the host starts it with 3). Turns go round by agility; on your turn use .p4 <action> <target number>. Last one standing wins.
// Every move reuses the real combat engine (lib/combat.js): same damage, stances, statuses, skills and cooldowns as a 1v1 duel.
const C = require('./combat'), H = require('./hunter'), db = require('./db');
const lobbies = new Map(), games = new Map(), byUser = new Map();   // jid -> lobby / game, uid -> jid
const LOBBY_TTL = 5 * 60000, TURN_MS = 90000, MAX = 4, MIN_START = 3;
const OFFICIAL = () => process.env.OFFICIAL_GC || 'https://chat.whatsapp.com/BmCDSQUYvqFHbNia2zOgLg';
const num = id => String(id).split('@')[0], tag = u => '@' + num(u.id);
const notify = (jid, text, mentions) => { try { const h = require('./duel').hooks; if (h && h.notify) h.notify(jid, text, mentions || []); } catch (e) {} };
const ATTACKS = ['punch', 'kick', 'slash'], SELF = ['parry', 'dodge', 'jump', 'block', 'charge'], NEEDS_TARGET = ATTACKS.concat(['skill', 'ultimate', 'counter', 'finish']);
const ALIAS = { guard: 'block', atk: 'punch', attack: 'punch', hit: 'punch', ult: 'ultimate' };
const ACTIONS = ATTACKS.concat(SELF, ['skill', 'ultimate', 'counter', 'finish']);

function gcLine() { return '\n👥 Official group: ' + OFFICIAL(); }
function lobbyText(l) { return '⚔️ *4-PLAYER PVP — LOBBY*\n\n' + l.players.map((u, i) => (i + 1) + '. ' + u.name + (i === 0 ? ' 👑 host' : '')).join('\n') + '\n\nPlayers: ' + l.players.length + '/' + MAX + '\nJoin with *.pvp4* · Leave: *.pvp4 leave*\n' + (l.players.length >= MIN_START ? 'Host: *.pvp4 start* to begin now.' : 'Needs ' + (MIN_START - l.players.length) + ' more to be startable (4 starts automatically).') + gcLine(); }
function expire() { const now = Date.now(); lobbies.forEach((l, jid) => { if (now - l.t > LOBBY_TTL) { l.players.forEach(u => byUser.delete(u.id)); lobbies.delete(jid); } }); }
const busy = u => byUser.has(u.id) ? byUser.get(u.id) : null;

function open(u, jid) {
  expire(); const realm = require('./realm');
  if (realm.isDead(u)) return { ok: false, text: '💀 You are dead. Wait for revival before fighting.' };
  if (games.has(jid)) return { ok: false, text: '⚔️ A 4-player fight is already running in this group. Watch it with *.pvp4 status*.' };
  if (C.fightOf(u)) return { ok: false, text: '❌ Finish your current fight first.' };
  const other = busy(u); if (other && other !== jid) return { ok: false, text: '❌ You are already in a 4-player PvP in another group.' };
  H.of(u);
  let l = lobbies.get(jid);
  if (!l) { l = { jid, host: u.id, players: [u], t: Date.now() }; lobbies.set(jid, l); byUser.set(u.id, jid); return { ok: true, text: lobbyText(l), lobby: l }; }
  if (l.players.some(x => x.id === u.id)) return { ok: false, text: 'You are already in the lobby.\n\n' + lobbyText(l) };
  if (l.players.length >= MAX) return { ok: false, text: 'The lobby is full.' };
  l.players.push(u); l.t = Date.now(); byUser.set(u.id, jid);
  if (l.players.length >= MAX) return begin(l);
  return { ok: true, text: lobbyText(l), lobby: l };
}
function leave(u, jid) {
  const l = lobbies.get(jid); if (!l || !l.players.some(x => x.id === u.id)) return { ok: false, text: 'You are not in a lobby here.' };
  l.players = l.players.filter(x => x.id !== u.id); byUser.delete(u.id);
  if (!l.players.length) { lobbies.delete(jid); return { ok: true, text: 'Lobby closed.' }; }
  if (l.host === u.id) l.host = l.players[0].id; return { ok: true, text: lobbyText(l) };
}
function start(u, jid) {
  const l = lobbies.get(jid); if (!l) return { ok: false, text: 'No lobby here. Open one with *.pvp4*.' };
  if (l.host !== u.id) return { ok: false, text: 'Only the host can start early.' };
  if (l.players.length < MIN_START) return { ok: false, text: 'You need at least ' + MIN_START + ' players (4 starts by itself).' };
  return begin(l);
}
function begin(l) {
  lobbies.delete(l.jid);
  const fs = l.players.map((u, i) => { const f = C.fighterFromUser(u); f.skillLv = H.of(u).skills; f.slot = i + 1; return f; });
  const order = fs.map((f, i) => i).sort((a, b) => fs[b].agi - fs[a].agi);
  const g = { jid: l.jid, users: l.players, p: fs, order, turn: 0, n: 1, log: [], out: [], done: false, t: Date.now(), timer: null };
  games.set(l.jid, g); g.log.push('🔔 The free-for-all begins! ' + fs[order[0]].name + ' is the fastest and moves first.');
  arm(g); return { ok: true, started: true, game: g, text: render(g), mentions: [cur(g).uid] };
}
const alive = g => g.p.filter(f => f.hp > 0);
const cur = g => g.p[g.order[g.turn % g.order.length]];
const userOf = (g, f) => g.users[f.slot - 1];
function arm(g) {
  clearTimeout(g.timer); const who = cur(g), mark = g.n + ':' + g.turn;
  g.timer = setTimeout(() => {
    if (g.done || games.get(g.jid) !== g || g.n + ':' + g.turn !== mark) return;
    g.log = ['⏰ *' + who.name + '* hesitates too long and loses the turn.']; advance(g); notify(g.jid, render(g), [cur(g).uid]);
    if (g.done) return; arm(g);
  }, TURN_MS); if (g.timer.unref) g.timer.unref();
}
function advance(g) {
  let guard = 0; do { g.turn++; guard++; if (g.turn % g.order.length === 0) g.n++; } while (cur(g).hp <= 0 && guard < 10);
  if (alive(g).length <= 1) finish(g);
}
function finish(g) {
  g.done = true; clearTimeout(g.timer); const win = alive(g)[0] || null;
  const place = (win ? [win] : []).concat(g.out.slice().reverse().map(i => g.p[i])).filter((f, i, a) => a.indexOf(f) === i);
  const R = require('./rpg'), avg = Math.round(g.p.reduce((s, f) => s + f.lvl, 0) / g.p.length), lines = [];
  place.forEach((f, i) => {
    const u = userOf(g, f), h = H.of(u), k = i === 0 ? 1 : i === 1 ? 0.5 : 0.2;
    const xp = Math.round((80 + avg * 14) * k), gold = Math.round((60 + avg * 12) * k), st = i === 0 ? 3 : i === 1 ? 1 : 0;
    const r = R.gainXp(u, xp); if (!H.mon(u) && i < 2) db.money(u, gold, 'pvp4', '4-player PvP #' + (i + 1)); h.cur.stones = (h.cur.stones || 0) + st;
    if (i === 0) { h.wins = (h.wins || 0) + 1; h.pvp4 = (h.pvp4 || 0) + 1; } else h.losses = (h.losses || 0) + 1;
    h.pvp4played = (h.pvp4played || 0) + 1;
    lines.push((['🥇', '🥈', '🥉', '4️⃣'][i]) + ' *' + u.name + '*: +' + r.gain + ' XP' + (i < 2 ? ', +' + gold + ' Gold' : '') + (st ? ', +' + st + ' Mana Stones' : '') + (r.ups ? ' · LEVEL UP x' + r.ups : ''));
  });
  g.final = lines.join('\n'); g.winner = win;
  g.users.forEach(u => byUser.delete(u.id)); games.delete(g.jid); db.save();
}
function render(g) {
  const row = f => (f.hp > 0 ? '🧑' : '💀') + ' [' + f.slot + '] *' + f.name + '* Lv' + f.lvl + '\n   ❤️ ' + C.bar(f.hp, f.max) + ' ' + Math.max(0, Math.round(f.hp)) + '/' + f.max + '  🔵 ' + Math.floor(f.mp >= 9999 ? 9999 : f.mp) + '  ⚡ ' + Math.floor(f.sta) + (Object.keys(f.st).length ? '  ' + Object.keys(f.st).join(',') : '') + (f.counterReady ? '  ↩️' : '');
  const head = '⚔️ *4-PLAYER PVP* · round ' + g.n + '\n' + g.log.slice(-9).join('\n') + '\n\n' + g.p.map(row).join('\n');
  if (g.done) return head + '\n\n🏆 ' + (g.winner ? '*' + g.winner.name + '* is the last one standing!' : 'Nobody survived.') + '\n\n' + g.final;
  return head + '\n\n▶️ Turn: *' + tag(userOf(g, cur(g))) + '*\n_.p4 punch|kick|slash <target#> · .p4 skill <skill#> <target#> · .p4 ultimate <target#> · .p4 block|dodge|parry|jump|charge · .p4 counter|finish <target#> · .pvp4 forfeit_';
}
function pickTarget(g, me, arg) {
  const foes = alive(g).filter(f => f !== me);
  if (/^[1-4]$/.test(String(arg || ''))) { const f = g.p[Number(arg) - 1]; if (!f || f === me) return { err: 'You cannot target yourself. Pick another number.' }; if (f.hp <= 0) return { err: f.name + ' is already out.' }; return { f }; }
  if (foes.length === 1) return { f: foes[0] };
  return { err: 'Pick a target number: ' + foes.map(f => '[' + f.slot + '] ' + f.name).join(', ') };
}
function act(u, jid, rawAction, args) {
  const g = games.get(jid); if (!g || !g.users.some(x => x.id === u.id)) return { ok: false, text: 'You are not in a 4-player fight here. Open one with *.pvp4*.' };
  let action = String(rawAction || '').toLowerCase(); action = ALIAS[action] || action;
  if (ACTIONS.indexOf(action) === -1) return { ok: false, text: '❌ Actions: ' + ACTIONS.join(', ') + ' (guard = block)' };
  const me = cur(g); if (me.uid !== u.id) return { ok: false, text: '⏳ It is not your turn. It is *' + me.name + '*\'s.' };
  args = (args || []).slice(); let tArg = null, sArg = null;
  if (action === 'skill') { if (args.length > 1 && /^[1-4]$/.test(args[args.length - 1])) tArg = args.pop(); sArg = args.join(' '); }
  else if (NEEDS_TARGET.indexOf(action) > -1) tArg = args[0];
  let foe = null;
  if (NEEDS_TARGET.indexOf(action) > -1) { const t = pickTarget(g, me, tArg); if (t.err) return { ok: false, text: '❌ ' + t.err }; foe = t.f; }
  else foe = alive(g).find(f => f !== me);
  g.log = []; C.startTurn({ log: g.log }, me);
  const sh = { p: [me, foe], mode: 'pvp', log: g.log, n: g.n, turn: 0, done: false };
  if (me.hp > 0) {
    const stunned = C.skip(me);
    if (stunned) g.log.push('⏭️ ' + me.name + ' is ' + stunned + ' and loses the turn.');
    else { const r = C.perform(sh, 0, action, sArg !== null ? sArg : undefined); if (r.err) { g.log = []; return { ok: false, text: '❌ ' + r.err }; } }
  }
  g.p.forEach((f, i) => { if (f.hp <= 0 && g.out.indexOf(i) === -1) { g.out.push(i); g.log.push('💀 *' + f.name + '* is out of the fight!'); } });
  g.t = Date.now(); advance(g); if (!g.done) arm(g);
  return { ok: true, done: g.done, text: render(g), mentions: g.done ? g.users.map(x => x.id) : [cur(g).uid] };
}
function forfeit(u, jid) {
  const g = games.get(jid); if (!g || !g.users.some(x => x.id === u.id)) return { ok: false, text: 'You are not in a 4-player fight here.' };
  const f = g.p.find(x => x.uid === u.id), was = cur(g) === f; f.hp = 0; g.out.push(g.p.indexOf(f)); g.log = ['🏳️ *' + f.name + '* forfeits.'];
  if (alive(g).length <= 1) finish(g); else if (was) { advance(g); if (!g.done) arm(g); }
  return { ok: true, text: render(g), mentions: g.done ? g.users.map(x => x.id) : [cur(g).uid] };
}
function status(jid) {
  expire(); const g = games.get(jid); if (g) return { ok: true, text: render(g), mentions: [cur(g).uid] };
  const l = lobbies.get(jid); if (l) return { ok: true, text: lobbyText(l) };
  return { ok: false, text: 'No 4-player PvP here. Open one with *.pvp4*.' + gcLine() };
}
function cancel(u, jid) { const l = lobbies.get(jid); if (!l) return { ok: false, text: 'No lobby to cancel.' }; if (l.host !== u.id) return { ok: false, text: 'Only the host can cancel.' }; l.players.forEach(x => byUser.delete(x.id)); lobbies.delete(jid); return { ok: true, text: '🚫 Lobby cancelled.' }; }
module.exports = { open, leave, start, act, forfeit, status, cancel, ACTIONS, _games: games, _lobbies: lobbies, MAX, MIN_START };
