'use strict';
const reg = require('../lib/registry');
const G = require('../lib/guilds');
const M = require('../lib/menu');
reg.add('guild', 'GUILD', c => {
  const n = x => M.note(x, c.platform || 'whatsapp'), sub = (c.args[0] || 'info').toLowerCase(), rest = c.args.slice(1).join(' ');
  const say = r => c.reply((r.ok ? '✅ ' : '❌ ') + r.msg);
  if (sub === 'list') return c.reply('🏰 *Guilds*\n' + G.list().slice(0, 15).map(g => '• [' + g.tag + '] *' + g.name + '* Lv' + g.level + ' — ' + g.members + ' members' + (g.open ? '' : ' 🔒')).join('\n'));
  if (sub === 'create') { const m = /^(.+?)(?:\s+\[?([A-Za-z0-9]{2,5})\]?)?$/.exec(rest); return say(G.create(c.u, m ? (m[2] ? m[1] : rest) : rest, m && m[2])); }
  if (sub === 'join') return say(G.join(c.u, rest));
  if (sub === 'leave') return say(G.leave(c.u));
  if (sub === 'donate') return say(G.deposit(c.u, c.args[1]));
  if (sub === 'open' || sub === 'close') return say(G.setOpen(c.u, sub === 'open'));
  if (sub === 'motto') return say(G.setMotto(c.u, rest));
  if (sub === 'activity') { const a = G.activity(c.u, 10); return c.reply(a.length ? '📜 *Guild activity*\n' + a.map(e => '• ' + e.text).join('\n') : '📜 No activity (or you have no guild).'); }
  const g = G.mine(c.u); if (!g) return c.reply('🏰 You are not in a guild.\n' + n('guild', c) + ' list · join <name> · create <name> [TAG]');
  const p = G.pub(g, c.u);
  return c.reply('🏰 *' + p.name + '* [' + p.tag + '] Lv' + p.level + '\n' + (p.motto ? '_' + p.motto + '_\n' : '') + '👑 Master: ' + p.owner + '\n👥 ' + p.members + ' members · XP ' + p.xp + '\nTop: ' + p.top.map(t => t.name + ' (Lv' + t.level + ')').join(', ') + '\n\n' + n('guild', c) + ' list | join | leave | donate <n> | activity | motto <text> | open | close');
}, 'Guild hall', { usage: 'guild [list|join|create|leave|donate|activity|motto|open|close]' });

// ---------- direct guild commands ----------
const db = require('../lib/db');
const say = (c, r) => c.reply((r.ok ? '✅ ' : '❌ ') + r.msg);
const P = process.env.PREFIX || '.';
// the treasury and war commands (.guildbank .guilddeposit .guildwithdraw .guildwar) live in commands/extra.js
const add = (names, fn, desc, usage) => reg.add(names, 'GUILD', fn, desc, { usage });
const run = sub => c => reg.get('guild').fn(Object.assign({}, c, { args: [sub].concat(c.args) }));
add(['guilds', 'guildlist'], run('list'), 'List all guilds');
add(['createguild', 'guildcreate'], run('create'), 'Found a guild (' + G.CFG.CREATE_COST + ' Yul)', 'createguild <name> [TAG]');
add(['joinguild', 'guildjoin'], run('join'), 'Join a guild', 'joinguild <name>');
add(['leaveguild', 'guildleave'], run('leave'), 'Leave your guild');
add(['guildinfo', 'myguild'], c => { if (!c.full) return run('info')(c); const g = G.find(c.full); if (!g) return c.reply('❌ Guild not found.'); const p = G.pub(g, c.u); return c.reply('🏰 *' + p.name + '* [' + p.tag + '] Lv' + p.level + '\n👑 ' + (p.owner || '-') + '\n👥 ' + p.members + ' members · wins ' + (g.wins || 0)); }, 'Guild details', 'guildinfo [name]');
add(['guildmembers'], c => { const g = G.mine(c.u); if (!g) return c.reply('❌ You are not in a guild.'); return c.reply('👥 *' + g.name + '*\n' + G.members(g).sort((a, b) => b.level - a.level).slice(0, 50).map(u => (u.id === g.owner ? '👑 ' : '• ') + u.name + ' Lv' + u.level).join('\n')); }, 'Members of your guild');
add(['guilddonate'], c => say(c, G.deposit(c.u, c.args[0])), 'Donate Yul for guild XP', 'guilddonate <amount>');
add(['guildkick'], c => { const t = c.target && c.target(); if (!t) return c.reply('Use: ' + P + 'guildkick @player'); return say(c, G.kick(c.u, db.getUser(db.resolve(t)))); }, 'Master: remove a member', 'guildkick @player');
add(['guildtop'], c => c.reply('🏆 *TOP GUILDS*\n' + G.list().sort((a, b) => b.xp - a.xp).slice(0, 10).map((g, i) => (i + 1) + '. ' + g.name + ' Lv' + g.level + ' · ' + g.xp + ' XP').join('\n')), 'Strongest guilds');
