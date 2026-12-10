'use strict';
const reg = require('../lib/registry');
const db = require('../lib/db');
const R = require('../lib/roles');
const W = require('../lib/webcore');

function target(c) {
  const raw = c.target && c.target();
  if (raw) {
    const id = db.resolve ? db.resolve(raw) : raw;
    if (db.data.users[id]) return db.data.users[id];
    const byId = Object.values(db.data.users).find(u => u.id === raw || u.id === id);
    if (byId) return byId;
  }
  const q = c.args[0];
  if (!q) return null;
  if (db.data.users[q]) return db.data.users[q];
  const id = db.resolve ? db.resolve(q) : q;
  if (db.data.users[id]) return db.data.users[id];
  return W.find(q);
}
function remaining(c) {
  const hasMention = !!(c.target && c.target());
  const args = c.args.slice(hasMention ? 0 : 1);
  if (hasMention && c.platform === 'whatsapp' && args[0] && args[0].startsWith('@')) args.shift();
  return args.join(' ').trim();
}
function staff(c) { if (R.canModerate(c)) return true; c.reply('🔒 Only the King, the Queen and the Monarchs may use this command.'); return false; }
function king(c) { if (c.isOwner || R.isOwner(c.u)) return true; c.reply('👑 Only the Creator may appoint Monarchs or change court titles.'); return false; }
function label(u) { const r = R.info(u); return r.icon + ' ' + r.title; }

reg.add('hierarchy', 'COURT', c => {
  const MON = require('../lib/monarchs'), all = Object.values(db.data.users), q = all.find(u => R.isQueen(u));
  // Monarchs and Rulers by might; the Queen is slotted in where she really stands (above only the two weakest seats)
  const rows = MON.SEATS.map(s => ({ m: MON.mightOf(s), t: (s.kind === 'monarch' ? '🜲 ' : '🜚 ') + '*' + s.title + '*' + (MON.holderOf(s.id) ? ' — ' + MON.holderOf(s.id).name : '') }));
  rows.push({ m: MON.QUEEN_MIGHT, t: '👸 *Queen*' + (q ? ' — ' + q.name : '') + ' _(weaker than almost every Monarch and Ruler)_' });
  rows.sort((a, b) => b.m - a.m);
  const rest = R.hierarchy().filter(r => ['Elite Hunter', 'Hunter', 'Citizen', 'Awakened', 'Exiled'].indexOf(r.title) > -1).map(r => r.icon + ' *' + r.title + '* — ' + r.desc);
  return c.reply('⚜️ *THE IMPERIAL HIERARCHY*\n\n👑 *King* — The Creator. Ultimate authority.\n🩸 Each seat may have a *Grand Marshal* (second in command).\n\n' + rows.map((r, i) => (i + 1) + '. ' + r.t).join('\n') + '\n\n' + rest.join('\n') + '\n\nYour standing: *' + label(c.u) + '*');
}, 'Show the ARCHITECT rank hierarchy (the Queen is weaker than almost all Monarchs and Rulers).');
reg.add(['throne', 'royals', 'king', 'queen'], 'COURT', c => {
  const all = Object.values(db.data.users), k = all.find(u => R.isOwner(u)), q = all.find(u => R.isQueen(u)), M = require('../lib/monarchs'), gm = M.marshalOf('creator');
  return c.reply('👑 *THE THRONE*\n\nKing: *' + (k ? k.name : 'the Creator') + '*\nGrand Marshal of the King: *' + (gm ? gm.name : 'vacant') + '*\nQueen: *' + (q ? q.name : 'vacant') + '*\n\n_Almost every Monarch and Ruler is stronger than the Queen._');
}, 'Who sits on the throne');
reg.add('setqueen', 'COURT', c => {
  if (!king(c)) return;
  const t = target(c);
  if (!t) return c.reply('Use: .setqueen @player (tag the player you want to crown).');
  const r = R.setQueen(t, c.u);
  return c.reply((r.ok ? '👸 ' : '❌ ') + r.msg, r.ok ? [t.id] : undefined);
}, 'Crown a player as Queen. Creator only.', { owner: true, usage: 'setqueen @player' });
reg.add('removequeen', 'COURT', c => {
  if (!king(c)) return;
  const r = R.setQueen(null, c.u);
  return c.reply((r.ok ? '👑 ' : '❌ ') + r.msg);
}, 'Remove the current Queen. Creator only.', { owner: true, usage: 'removequeen' });
reg.add(['title', 'mytitle'], 'COURT', c => {
  const t = target(c) || c.u;
  return c.reply('⚜️ *' + t.name + '*\nStanding: *' + label(t) + '*' + (t.exiled ? '\nStatus: ACCESS SUSPENDED' : '') + (t.warns ? '\nWarnings: ' + t.warns : ''));
}, 'Show your title or another player’s title.', { usage: 'title [player]' });
reg.add('mod', 'COURT', c => {
  if (!king(c)) return; const t = target(c); if (!t) return c.reply('Use: mod @player [squad 1-9 or name] (the player becomes that squad Monarch).');
  const r = R.setModerator(t, true, c.u, remaining(c).split(/\s+/)[0] || undefined); return c.reply((r.ok ? '🎗️ ' : '❌ ') + r.msg);
}, 'Appoint a Monarch (a moderator) of one of the 9 squads. Creator only.', { owner: true, usage: 'mod <player> [squad]' });
reg.add('unmod', 'COURT', c => {
  if (!king(c)) return; const t = target(c); if (!t) return c.reply('Use: unmod @player or unmod <player ID/name>.');
  const r = R.setModerator(t, false, c.u); return c.reply((r.ok ? '⬇️ ' : '❌ ') + r.msg);
}, 'Remove a Monarch. Creator only.', { owner: true, usage: 'unmod <player>' });
reg.add('settitle', 'COURT', c => {
  if (!king(c)) return; const t = target(c); if (!t) return c.reply('Use: settitle @player <noble|knight|citizen|peasant>.');
  const title = remaining(c).split(/\s+/)[0] || c.args[1];
  const r = R.setTitle(t, title, c.u); return c.reply((r.ok ? '⚜️ ' : '❌ ') + r.msg);
}, 'Assign a non-staff court title (King only).', { owner: true, usage: 'settitle <player> <title>' });
reg.add('exile', 'COURT', c => {
  if (!staff(c)) return; const t = target(c); if (!t) return c.reply('Use: exile @player [reason].');
  const r = R.exile(t, c.u, remaining(c), c.isOwner); return c.reply((r.ok ? '⛓️ ' : '❌ ') + r.msg);
}, 'Exile a player from ARCHITECT. King and Moderators only.', { usage: 'exile <player> [reason]' });
reg.add('pardon', 'COURT', c => {
  if (!staff(c)) return; const t = target(c); if (!t) return c.reply('Use: pardon @player.');
  const r = R.pardon(t, c.u, c.isOwner); return c.reply((r.ok ? '🕊️ ' : '❌ ') + r.msg);
}, 'Restore an Exiled player. King and Moderators only.', { usage: 'pardon <player>' });
reg.add('warnplayer', 'COURT', c => {
  if (!staff(c)) return; const t = target(c); if (!t) return c.reply('Use: warnplayer @player [reason].');
  const r = R.warn(t, c.u, remaining(c), c.isOwner); return c.reply((r.ok ? '⚠️ ' : '❌ ') + r.msg);
}, 'Issue a formal player warning. King and Moderators only.', { usage: 'warnplayer <player> [reason]' });
reg.add('warnings', 'COURT', c => {
  if (!staff(c)) return; const t = target(c) || c.u;
  const hist = (t.modHistory || []).filter(x => /^warning/.test(x.action)).slice(-10);
  return c.reply('⚠️ *Warnings — ' + t.name + '*\nTotal: *' + (t.warns || 0) + '*\n' + (hist.length ? hist.map(x => '• ' + new Date(x.at).toLocaleString() + ' — ' + x.reason).join('\n') : 'No recorded warnings.'));
}, 'View warning history. King and Moderators only.', { usage: 'warnings [player]' });
