'use strict';
// The official gambling group. Set GAMBLE_GC (or GMBLE_GC) to the group's invite link or its id (see .gcid).
// All gambling (games and duel bets) works ONLY inside that group. With nothing set, gambling is closed.
const raw = () => String(process.env.GAMBLE_GC || process.env.GMBLE_GC || process.env.gmble_gc || process.env.gamble_gc || process.env.OFFICIAL_GC || process.env.OFFICIAL_GROUP || 'https://chat.whatsapp.com/BmCDSQUYvqFHbNia2zOgLg').trim();
const cache = new Map();
const linkCode = v => (/chat\.whatsapp\.com\/(?:invite\/)?([A-Za-z0-9_-]+)/.exec(v) || [])[1] || null;
function officialId() {
  const v = raw(); if (!v) return null;
  if (/^[\d-]+@g\.us$/.test(v)) return v;
  if (/^[\d-]{10,}$/.test(v)) return v + '@g.us';
  return cache.get(v) || null;
}
async function ensure(sock) {
  const v = raw(), code = linkCode(v);
  if (code && !cache.has(v) && sock && sock.groupGetInviteInfo) {
    try { const i = await sock.groupGetInviteInfo(code); if (i && i.id) cache.set(v, i.id); } catch (e) { console.log('[gamble] could not read the GAMBLE_GC invite link:', e.message); }
  }
  return officialId();
}
const isOfficial = jid => !!jid && jid === officialId();
function denied() {
  const v = raw();
  if (!v) return '🎰 Gambling is closed. The owner has not set an official gamble group yet (GAMBLE_GC).';
  if (!officialId()) return '🎰 I cannot verify the official gamble group yet. The owner should check GAMBLE_GC (see .gcid).';
  return '🚫 Gambling is only allowed in the *official gamble group*.' + (linkCode(v) ? '\n' + v : '');
}
// wraps a command so it only runs inside the official group (nobody is exempt)
const only = fn => async c => {
  if (c.platform !== 'whatsapp' || c.web) return c.reply(denied());
  await ensure(c.sock);
  return isOfficial(c.jid) ? fn(c) : c.reply(denied());
};
module.exports = { raw, officialId, ensure, isOfficial, denied, only };
