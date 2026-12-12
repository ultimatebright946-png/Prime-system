'use strict';
// 4-player PvP on WhatsApp (see lib/pvp4.js).
const reg = require('../lib/registry'), V = require('../lib/pvp4');
const out = (c, r) => c.reply(r.text, r.mentions || (c.u ? [c.u.id] : []));
const lobbyMentions = r => r.lobby ? r.lobby.players.map(u => u.id) : (r.mentions || []);
reg.add(['pvp4', '4pvp', 'ffa'], 'COMBAT', c => {
  if (!c.isGroup || c.platform !== 'whatsapp') return c.reply('❌ 4-player PvP is played inside a WhatsApp group.');
  const sub = (c.args[0] || '').toLowerCase();
  if (sub === 'leave') return out(c, V.leave(c.u, c.jid));
  if (sub === 'start') { const r = V.start(c.u, c.jid); return c.reply(r.text, r.mentions || []); }
  if (sub === 'status') return out(c, V.status(c.jid));
  if (sub === 'cancel') return out(c, V.cancel(c.u, c.jid));
  if (sub === 'forfeit' || sub === 'quit') return out(c, V.forfeit(c.u, c.jid));
  const r = V.open(c.u, c.jid); return c.reply(r.text, lobbyMentions(r));
}, 'Open or join a 4-player free-for-all PvP lobby (last one standing wins)', { usage: 'pvp4 [start|leave|status|cancel|forfeit]', platforms: ['whatsapp'] });
reg.add(['p4'], 'COMBAT', c => {
  if (!c.isGroup || c.platform !== 'whatsapp') return c.reply('❌ Use .p4 in the group where the 4-player fight is.');
  if (!c.args[0]) return c.reply('Use: .p4 <action> <target#>\nActions: ' + V.ACTIONS.join(', ') + ' (guard = block)\nExample: .p4 slash 3 · .p4 skill 1 2 · .p4 block');
  const r = V.act(c.u, c.jid, c.args[0], c.args.slice(1)); return out(c, r);
}, 'Take your turn in a 4-player PvP', { usage: 'p4 <action> [target#]', platforms: ['whatsapp'] });
