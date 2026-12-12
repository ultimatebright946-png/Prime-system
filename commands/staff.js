'use strict';
// Staff and owner commands: modlist, revive, fallen, broadcast, saveall, community, owner economy tools and the GitHub force-push.
const reg = require('../lib/registry');
const db = require('../lib/db');
const R = require('../lib/rpg');
const RO = require('../lib/roles');
const CL = require('../lib/realm');
const AN = require('../lib/anim');
const M = require('../lib/media');
const MENU = require('../lib/menu');
const W = require('../lib/webcore');
const { num } = require('../lib/util');
const P = process.env.PREFIX || '.';
const n = (name, c) => MENU.note(name, (c && c.platform) || 'whatsapp');
const sm = MENU.small;
const box = (icon, title, lines) => '╭━━〔 ' + icon + ' ' + sm(title) + ' 〕━━┈⊷\n' + lines.map(l => '┃ ' + l).join('\n') + '\n╰━━━━━━━━━━━━┈⊷';
const fmtMin = ms => { const m = Math.ceil(ms / 60000); return m >= 60 ? Math.floor(m / 60) + 'h ' + (m % 60) + 'm' : m + ' min'; };
// ---------- helpers ----------
function who(c) {
  const raw = c.target && c.target();
  if (raw) { const id = db.resolve ? db.resolve(raw) : raw; if (db.data.users[id]) return db.data.users[id]; }
  const q = c.args[0]; if (!q) return null;
  return db.data.users[db.resolve ? db.resolve(q) : q] || W.find(q);
}
function rest(c) { const has = !!(c.target && c.target()); const a = c.args.slice(has ? 0 : 1); if (has && a[0] && /^@/.test(a[0])) a.shift(); return a.join(' ').trim(); }
const staff = c => !!(c.isOwner || RO.canModerate(c));
const art = e => [M.local('cards/' + e.slug), M.cachedChar(e.name, e.anime), () => M.charImage(e.name, e.anime)];
// text-only on Discord and the website console; a picture on WhatsApp
async function withPic(c, e, text, mentions) {
  if (e && c.platform === 'whatsapp' && !c.web && c.sock && c.jid) return M.image(c.sock, c.jid, art(e), text, mentions || [], c.msg);
  return c.reply(text, mentions || []);
}
const heartsLine = (u, s) => R.masks(R.curHp(u), s.hp) + ' ' + R.curHp(u) + '/' + s.hp;

reg.add('modlist', 'COURT', c => {
  if (!staff(c)) return c.reply('🔒 Only the Creator and the Monarchs/Rulers can see the staff list.');
  const MON = require('../lib/monarchs');
  const lines = MON.SEATS.map((s, i) => (i + 1) + '. ' + (s.kind === 'monarch' ? '🜲' : '🜚') + ' ' + s.title + ' (' + s.name + ') — ' + (MON.holderOf(s.id) ? '*' + MON.holderOf(s.id).name + '*' : '_vacant_'));
  return c.reply('🜲 *MONARCHS & RULERS* (' + MON.holders().length + '/18)\n' + lines.join('\n') + '\n\n👑 The Creator: owner');
});
// ---------- death and revival ----------
reg.add(['revive', 'raise'], 'COURT', c => {
  if (!(c.isOwner || CL.canRevive(c.u))) return c.reply('🔒 Only a *Monarch*, a *Ruler* or the *Creator* can revive the fallen.');
  const t = who(c); if (!t) return c.reply('Use: ' + n('revive', c) + ' @player');
  const r = CL.revive(t, c.u, c.isOwner); return c.reply(r.ok ? r.msg : '❌ ' + r.msg, t.id ? [t.id] : []);
}, 'Revive a dead hunter. Monarchs, Rulers and the Creator can.', { usage: 'revive <player>' });
reg.add('fallen', 'COURT', c => {
  if (!staff(c)) return c.reply('🔒 Only the Creator and the Monarchs/Rulers can see the fallen.');
  const d = Object.values(db.data.users).filter(x => CL.isDead(x));
  return c.reply(d.length ? '💀 *THE FALLEN* (' + d.length + ')\n' + d.slice(0, 40).map(x => '• ' + x.name + ' — ' + fmtMin(Date.now() - x.clover.dead.at) + ' ago' + (x.clover.dead.where ? ' in ' + x.clover.dead.where : '')).join('\n') + '\n\nRevive: ' + n('revive', c) + ' @player' : '✨ Nobody is dead right now.');
}, 'List the dead (owner and moderators)');

reg.add(['saveall', 'savedb'], 'OWNER', c => { if (!c.isOwner) return c.reply('🔒 Owner only.'); const ok = db.flush(); const f = require('../lib/store').backupNow('manual'); return c.reply(ok ? '💾 Every account is saved to disk (' + Object.keys(db.data.users).length + ' players)' + (f ? ' and backed up.' : '.') : '❌ Save failed. See the logs.'); }, 'Owner: save every account to disk now and make a backup', { owner: true });

// ---------- .broadcast : owner and captains ----------
const BC_LIMIT = 1000;
reg.add(['broadcast', 'bc'], 'COURT', async c => {
  if (!staff(c)) return c.reply('🔒 Only the *Creator* and the *Monarchs/Rulers* can broadcast.');
  if (c.platform !== 'whatsapp' || !c.sock || !c.sock.groupFetchAllParticipating) return c.reply('📣 Broadcasts are sent from WhatsApp.');
  const text = c.full.trim(); if (!text) return c.reply('Use: ' + n('broadcast', c) + ' <message>\nSends your announcement to every group the bot is in.');
  if (text.length > BC_LIMIT) return c.reply('❌ Keep it under ' + BC_LIMIT + ' characters (yours: ' + text.length + ').');
  const now = Date.now(); if (!c.isOwner && now - (c.u.bcLast || 0) < 120000) return c.reply('⏳ Wait ' + Math.ceil((120000 - (now - c.u.bcLast)) / 1000) + 's between broadcasts.');
  let groups; try { groups = Object.keys(await c.sock.groupFetchAllParticipating()); } catch (e) { return c.reply('❌ Could not read the group list. Try again in a minute.'); }
  if (!groups.length) return c.reply('The bot is not in any groups yet.');
  c.u.bcLast = now; const sq = require('../lib/monarchs').seatOf(c.u);
  const msg = box('📣', 'system announcement', text.split('\n')) + '\n— ' + (c.isOwner ? '👑 The Creator' : (sq ? '🜲 ' + sq.title : 'Staff')) + ' *' + c.u.name + '*';
  const delay = parseInt(process.env.BROADCAST_DELAY_MS, 10) || 2000;
  await c.reply('📣 Broadcasting to *' + groups.length + '* groups (about ' + Math.ceil(groups.length * delay / 1000) + 's). I will report when done.');
  let ok = 0, fail = 0;
  for (const g of groups) { try { await c.sock.sendMessage(g, { text: msg }); ok++; } catch (e) { fail++; } await AN.sleep(delay + Math.floor(Math.random() * 600)); }
  (db.data.broadcasts = db.data.broadcasts || []).push({ t: now, by: c.u.id, n: groups.length, ok, text: text.slice(0, 200) }); if (db.data.broadcasts.length > 50) db.data.broadcasts.shift(); db.save();
  return c.reply('✅ Broadcast finished: *' + ok + '* sent' + (fail ? ', ' + fail + ' failed' : '') + '.');
}, 'Send an announcement to every group the bot is in (owner and moderators only)', { usage: 'broadcast <message>', platforms: ['whatsapp'] });

// ---------- links ----------
reg.add(['community', 'communitygc'], 'GENERAL', c => c.reply('🌍 *ARCHITECT COMMUNITY*\n' + W.COMMUNITY_URL + '\n\n👥 *Official group*\n' + W.GROUP_URL), 'The official community and group links');

// ---------- owner: add / remove mana XP, Yul and XP ----------
const gateO = fn => c => (c.isOwner ? fn(c) : c.reply('🔒 Owner only.'));
const fmt = x => Number(x).toLocaleString('en-US');
function ownerArgs(c) {
  const amt = Math.floor(Number(String(c.args[0] || '').replace(/[,_]/g, ''))); const raw = c.target && c.target(); let t;
  if (raw) t = db.data.users[db.resolve ? db.resolve(raw) : raw]; else if (c.args.length > 1) t = W.find(c.args.slice(1).join(' ')) || W.find(c.args[1]); else t = c.u;
  return { n: amt >= 1 && amt <= 1e12 ? amt : 0, t };
}
const you = (t, c) => t.name + (t.id === c.u.id ? ' (you)' : '');
reg.add(['addyul'], 'OWNER', gateO(c => { const o = ownerArgs(c); if (!o.n) return c.reply('Use: ' + n('addyul', c) + ' <amount> [player]'); if (!o.t) return c.reply('Player not found.');
  db.money(o.t, o.n, 'owner-grant', 'Granted by the Creator'); db.save(); return c.reply('🪙 Added *' + fmt(o.n) + '* Yul to *' + you(o.t, c) + '*. Wallet: ' + fmt(o.t.coins) + ' Yul'); }), 'Owner: add Yul', { owner: true, usage: 'addyul <amount> [player]' });
reg.add(['removeyul', 'takeyul'], 'OWNER', gateO(c => { const o = ownerArgs(c); if (!o.n) return c.reply('Use: ' + n('removeyul', c) + ' <amount> [player]'); if (!o.t) return c.reply('Player not found.');
  const take = Math.min(o.n, o.t.coins); db.money(o.t, -take, 'owner-take', 'Removed by the Creator'); db.save(); return c.reply('➖ Removed *' + fmt(take) + '* Yul from *' + you(o.t, c) + '*. Wallet: ' + fmt(o.t.coins) + ' Yul'); }), 'Owner: remove Yul', { owner: true, usage: 'removeyul <amount> [player]' });
reg.add(['removexp', 'takexp'], 'OWNER', gateO(c => { const o = ownerArgs(c); if (!o.n) return c.reply('Use: ' + n('removexp', c) + ' <amount> [player]'); if (!o.t) return c.reply('Player not found.');
  const t = o.t, before = t.level; let left = o.n; t.xp = t.xp || 0;
  while (left > 0) { if (t.xp >= left) { t.xp -= left; left = 0; } else { left -= t.xp; t.xp = 0; if (t.level <= 1) break; t.level--; t.xp = R.xpNeeded(t.level); } }
  t.xpNeeded = R.xpNeeded(t.level); db.save(); return c.reply('➖ Removed XP from *' + you(t, c) + '*. Level ' + before + ' → *' + t.level + '*.'); }), 'Owner: remove XP (can lower the level)', { owner: true, usage: 'removexp <amount> [player]' });
reg.add('setlevel', 'OWNER', gateO(c => { const o = ownerArgs(c); if (!o.n) return c.reply('Use: ' + n('setlevel', c) + ' <1-' + CL.LEVEL_CAP + '> [player]'); if (!o.t) return c.reply('Player not found.');
  o.t.level = Math.min(CL.LEVEL_CAP, o.n); o.t.xp = 0; o.t.xpNeeded = R.xpNeeded(o.t.level); db.save(); return c.reply('🎚️ *' + you(o.t, c) + '* is now level *' + o.t.level + '*.'); }), 'Owner: set a level', { owner: true, usage: 'setlevel <level> [player]' });


// ---------- owner: force-push the source to GitHub ----------
let pushing = false;
reg.add(['github', 'gitpush', 'push'], 'OWNER', async c => {
  if (!c.isOwner) return c.reply('🔒 Owner only.');
  const GP = require('../lib/gitpush');
  if ((c.args[0] || '').toLowerCase() === 'status') return c.reply('🐙 *GitHub push*\nRepo: ' + GP.REPO() + '\nBranch: ' + GP.BRANCH() + '\nToken: ' + (process.env.GITHUB_TOKEN ? 'set' : '*missing* (set GITHUB_TOKEN)') + '\nNever uploaded: .env, auth, data, backups, node_modules.');
  if (pushing) return c.reply('⏳ A push is already running.');
  pushing = true;
  try {
    await c.reply('🐙 Force-pushing to *' + GP.REPO() + '* (' + GP.BRANCH() + ')… this replaces the branch with the current files.');
    const r = await GP.push(c.full || 'Update from the Architect');
    return c.reply(r.ok ? '✅ ' + r.msg + (r.skipped.length ? '\nSkipped: ' + r.skipped.join(', ') : '') + '\n' + r.url : '❌ ' + r.msg);
  } finally { pushing = false; }
}, 'Owner: force-push the bot files to GitHub (needs GITHUB_TOKEN)', { owner: true, usage: 'github [commit message] | github status' });
