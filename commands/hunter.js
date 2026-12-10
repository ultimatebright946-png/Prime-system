'use strict';
// Hunter commands: profile, race, class, skills, interactive combat, Architect controls, message editing.
const reg = require('../lib/registry'), db = require('../lib/db');
const H = require('../lib/hunter'), Races = require('../lib/races'), Classes = require('../lib/classes'), C = require('../lib/combat'), A = require('../lib/architect');
const anim = require('../lib/anim'), { num } = require('../lib/util');
const box = (icon, title, lines) => '╭━━〔 ' + icon + ' ' + title + ' 〕━━┈⊷\n' + lines.map(l => '┃ ' + l).join('\n') + '\n╰━━━━━━━━━━━━┈⊷';

reg.add(['hunter', 'hunterinfo', 'status'], 'HUNTER', c => {
  const u = c.u, h = H.of(u), s = H.stats(u), ra = H.race(u), cl = H.cls(u), rk = H.rankOf(u);
  const tag = H.isCreator(u) ? '👑 THE CREATOR' : H.isMonarch(u) ? '🜲 MONARCH / RULER' : H.isVessel(u) ? '🩸 VESSEL' : rk.name;
  return c.reply(box('🜏', 'hunter status', ['👤 ' + u.name, '🏷️ ' + tag, '🏅 Level ' + u.level + ' (' + u.xp + '/' + u.xpNeeded + ' XP)', ra.icon + ' Race: ' + ra.name, cl.icon + ' Class: ' + cl.name, '🌀 Affinity: ' + h.affinity, '🔵 Mana pool: ' + (H.mon(u) ? '∞' : h.manaPool), '🌱 Potential: ' + h.potential + '%',
    '❤️ HP ' + s.maxHp + ' · 🔵 MP ' + (H.mon(u) ? '∞' : s.maxMp), '💪 STR ' + s.str + ' · ⚡ AGI ' + s.agi + ' · 🧠 INT ' + s.int, '🛡️ DEF ' + s.def + ' · 💨 EVA ' + s.eva + ' · 🎯 Crit ' + s.crit.toFixed(1) + '%',
    '⚔️ Wins ' + h.wins + ' · Kills ' + h.kills + ' · PvP ' + h.pvp, '💰 Gold ' + u.coins + ' · 💎 Stones ' + (h.cur.stones || 0) + ' · 🎟️ Tokens ' + (h.cur.tokens || 0), '✨ Power ' + H.power(u)]));
}, 'Your hunter status card');
reg.add(['race', 'myrace'], 'HUNTER', c => {
  const q = c.full, ra = q ? Races.get(q) : H.race(c.u);
  if (q && !ra) return c.reply('❌ Unknown race. Races: ' + Races.LIST.map(r => r.name).join(', '));
  const b = ra.bonus, bt = Object.keys(b).filter(k => b[k] && k !== 'manaMul').map(k => (b[k] > 0 ? '+' : '') + b[k] + ' ' + k).join(', ');
  return c.reply(box(ra.icon, ra.name.toLowerCase(), [ra.desc, '', '✅ Advantages: ' + ra.adv.join('; '), '⚠️ Disadvantages: ' + ra.dis.join('; '), '⚔️ Special: ' + ra.special.join(', '), '🧬 Passive: ' + ra.passive.join('; '), '📈 Bonuses: ' + bt + ' · mana x' + (b.manaMul || 1), '🌀 Affinity: ' + ra.affinity, '🦋 Evolution: ' + ra.evo.join(' → '), '🔥 Transformation: ' + ra.transform.name + ' - ' + ra.transform.desc]));
}, 'Your race, or see another with .race <name>', { usage: 'race [name]' });
reg.add(['class', 'myclass', 'classes'], 'HUNTER', c => {
  const q = c.full; if (c.cmd === 'classes') return c.reply(box('🎓', 'classes', Classes.LIST.map(k => k.icon + ' ' + k.name + ' - ' + k.spec)));
  const cl = q ? Classes.get(q) : H.cls(c.u); if (!cl) return c.reply('❌ Unknown class. See .classes');
  return c.reply(box(cl.icon, cl.name.toLowerCase(), ['🎯 ' + cl.spec, '🧬 Passive: ' + cl.passive, '⚠️ Weakness: ' + cl.weak, '⚔️ Skills: ' + cl.skills.map(s => s.name + ' (Lv' + s.lvl + ', ' + s.sys + ')').join(', '), '🌟 Ultimate: ' + cl.ultimate.name + ' (Lv' + cl.ultimate.lvl + ')', '🦋 Evolution: ' + cl.evo.join(' → ')]));
}, 'Your combat class', { usage: 'class [name]' });
reg.add(['skills', 'myskills', 'skilllist'], 'HUNTER', c => {
  const l = H.skillList(c.u).filter(s => !H.mon(c.u) || s.cls === H.cls(c.u).id || true).slice(0, 70);
  const mine = H.mon(c.u) ? l : l;
  return c.reply(box('📜', 'skills', mine.map((s, i) => (i + 1) + '. ' + (s.unlocked ? '✅' : '🔒Lv' + s.lvl) + ' *' + s.name + '* [' + s.sys + '] ' + s.mp + 'MP x' + s.pow + ' Lv' + s.slvl).concat(['', 'Use: .skill <number|name>   Improve: .upgradeskill <name>'])));
}, 'Your skills and ultimate');
reg.add(['upgradeskill', 'skillup'], 'HUNTER', c => { const r = H.upgradeSkill(c.u, c.full); return c.reply((r.ok ? '✅ ' : '❌ ') + r.msg); }, 'Improve a skill with Mana Stones', { usage: 'upgradeskill <skill>' });
reg.add(['hunterboard', 'toph'], 'HUNTER', c => {
  const list = Object.values(db.data.users).filter(u => u.hunter && u.hunter.v && !H.mon(u) && !H.isCreator(u) && !H.isVessel(u)).sort((a, b) => H.power(b) - H.power(a)).slice(0, 10);
  return c.reply(box('🏆', 'hunter leaderboard', list.length ? list.map((u, i) => (i + 1) + '. ' + u.name + ' · ' + H.rankOf(u).name + ' · Lv' + u.level + ' · ' + H.power(u) + ' power') : ['No hunters yet.']));
}, 'Top hunters (Monarchs, Vessels and the Creator are not listed)');

// ---------- combat ----------
const play = async (c, r) => c.reply(r.text);
reg.add(['fight', 'gate', 'hunt1'], 'COMBAT', c => play(c, C.startHunt(c.u, 'pve')), 'Enter a gate and fight a monster with real combat actions');
reg.add(['survival'], 'COMBAT', c => play(c, C.startHunt(c.u, 'survival')), 'Survival battle: endless waves of monsters');
// WhatsApp now tags people by hidden "lid" ids. Resolve the tagged/quoted person to a real player, loading the group's member list if needed.
async function resolveFoe(c) {
  let t = c.target(); if (!t) return null;
  if (/@lid$/.test(t) && !db.data.alias[t] && c.isGroup) { try { const m = await require('../lib/groups').meta(c.sock, c.jid, true); ((m && m.participants) || []).forEach(p => { if (p.id && /@lid$/.test(p.id) && (p.phoneNumber || p.jid)) db.link(p.id, p.phoneNumber || p.jid); }); } catch (e) {} }
  const id = db.resolve(t); return { jid: t, u: db.getUser(id) };
}
reg.add(['pvp'], 'COMBAT', async c => {
  const f = await resolveFoe(c); if (!f) return c.reply('Tag a hunter or reply to their message: .pvp @player');
  if (f.u.id === c.u.id) return c.reply('You cannot duel yourself.');
  try { H.of(f.u); } catch (e) {}
  const r = C.challenge(c.u, f.u, c.jid); return c.reply(r.text + (r.ok ? '\n⏱️ ' + f.u.name + ' must send *.accept* (it works for 2 minutes).\n\n⚔️ *PVP COMMANDS*\n.attack: .punch · .kick · .slash\n.defense: .block · .parry · .dodge · .jump\n.tactics: .counter · .charge · .retreat\n.special: .skill <number|name> · .ultimate · .domain (Domain Expansion) · .finish\n.status: .fightstatus\n\nUse one action on your turn. Domain Expansion costs 40 MP + 25 stamina and has a 6-turn cooldown.' : ''), [f.jid]);
}, 'Challenge a hunter to a PvP duel with real combat actions', { usage: 'pvp @player' });
reg.add(['accept'], 'COMBAT', c => { const r = C.accept(c.u); if (!r.ok && /No pending/.test(r.text)) { const q = reg.get('startquest'); if (q) return q.fn(c); } return c.reply(r.text); }, 'Accept a PvP challenge (or a quest)');
reg.add(['decline'], 'COMBAT', c => c.reply(C.decline(c.u).text), 'Decline a PvP challenge');
reg.add(['fightstatus', 'battle1'], 'COMBAT', c => { const f = C.fightOf(c.u); return c.reply(f ? C.render(f) : 'You are not in a fight.'); }, 'Show your current battle');
['punch', 'kick', 'slash', 'parry', 'dodge', 'jump', 'block', 'counter', 'charge', 'domain', 'skill', 'ultimate', 'retreat', 'finish'].forEach(a => {
  reg.add(a === 'domain' ? ['domain', 'domainexpansion', 'de'] : a, 'COMBAT', c => { const r = C.act(c.u, a, c.full); return c.reply(r.text); }, ({ punch: 'Punch: physical damage', kick: 'Kick: low attack, can be jumped', slash: 'Slash: strong ground attack', parry: 'Parry: deflect the next attack and open a counter', dodge: 'Dodge: avoid the next attack by agility', jump: 'Jump: evade ground attacks', block: 'Block: cut incoming damage', counter: 'Counter: punish after a successful parry', charge: 'Charge: next attack deals double', domain: 'Domain Expansion: 2-turn combat field, stronger unavoidable attacks and reduced incoming damage; 40 MP, 25 stamina, 6-turn cooldown', skill: 'Use a class skill: .skill <number|name>', ultimate: 'Your ultimate (level 100)', retreat: 'Flee the battle', finish: 'Finish a foe below 20% HP' })[a]);
});

// ---------- the Architect ----------
reg.add(['architect', 'system', 'systemstatus'], 'ARCHITECT', c => {
  const sub = (c.args[0] || '').toLowerCase(), cf = c.isGroup ? A.cfg(c.jid) : null;
  if (c.cmd !== 'architect' || !sub) return c.reply(box('🜏', 'the architect', ['Status: ONLINE', 'Hunters registered: ' + Object.values(db.data.users).filter(u => u.hunter && u.hunter.v).length, 'Auto-speech here: ' + (cf ? (cf.on ? 'ON' : 'OFF') + ' · mood ' + cf.mood : 'DMs: ON'), '', '.architect on|off|mood <savage|cold|playful|calm>|personality']));
  if (sub === 'personality') return c.reply(A.personality());
  if (!c.isGroup) return c.reply('Group only.');
  if (['on', 'off', 'mood'].indexOf(sub) === -1) return c.reply('.architect on | off | mood <name> | personality');
  if (!(c.isOwner || c.u.mod)) { return require('../lib/groups').check(c, false).then(g => { if (!g.ok && !g.senderAdmin) return c.reply('🔒 Group admins only.'); return apply(); }); }
  return apply();
  function apply() { if (sub === 'mood') { return c.reply(A.setMood(c.jid, c.args[1]) ? '🎭 Mood set to *' + c.args[1].toLowerCase() + '*.' : 'Moods: ' + A.MOODS.join(', ')); } A.setOn(c.jid, sub === 'on'); return c.reply(sub === 'on' ? '🜏 The Architect will now speak when it pleases.' : '🜏 The Architect falls silent. It is still watching.'); }
}, 'Architect settings: on, off, mood, personality', { usage: 'architect [on|off|mood <m>|personality]' });

// ---------- edit a bot message (only our own messages, within WhatsApp\'s edit window) ----------
reg.add(['edit', 'editmsg'], 'ARCHITECT', async c => {
  if (!c.sock || c.platform !== 'whatsapp') return c.reply('Editing works on WhatsApp only.');
  const text = c.full; if (!text) return c.reply('Use: .edit <new text> (reply to one of my messages, or I edit my last message here).');
  const key = (c.sentLog && c.sentLog(c.jid, c.quotedId)) || null; if (!key) return c.reply('❌ I can only edit my own recent messages (WhatsApp allows about 15 minutes). Reply to one of my messages.');
  try {
    const frames = [0, 25, 50, 75, 100].map(p => '「ARCHITECT EDITING MESSAGE」\n\nProgress: ' + p + '%\n\n' + '█'.repeat(Math.round(p / 100 * 19)) + '░'.repeat(19 - Math.round(p / 100 * 19)));
    for (const f of frames) { await c.sock.sendMessage(c.jid, { text: f, edit: key }); await anim.sleep(500); }
    await c.sock.sendMessage(c.jid, { text, edit: key });
    return c.reply('「ARCHITECT」 Message successfully updated.');
  } catch (e) { return c.reply('❌ WhatsApp refused the edit (too old, or not my message).'); }
}, 'Edit one of the bot\'s own messages (with a progress animation)', { usage: 'edit <new text>' });
reg.add(['mana', 'mp'], 'HUNTER', c => { const h = H.of(c.u), s = H.stats(c.u); return c.reply(box('🔵', 'mana', ['Mana pool: ' + (H.mon(c.u) ? '∞ (Monarch)' : h.manaPool), 'Combat MP: ' + (H.mon(c.u) ? '∞' : s.maxMp), 'Affinity: ' + h.affinity, 'Mana Stones: ' + (h.cur.stones || 0) + ' (upgrade skills with .upgradeskill)', 'MP refills every fight and regenerates each turn.'])); }, 'Your mana pool and affinity');

// ---------- .manaf : the mana of this whole group chat ----------
reg.add(['manaf', 'gcmana', 'groupmana'], 'HUNTER', async c => {
  if (!c.isGroup || c.platform !== 'whatsapp') return c.reply('❌ Use .manaf inside a WhatsApp group.');
  const GR = require('../lib/groups'); let m; try { m = await GR.meta(c.sock, c.jid); } catch (e) { return c.reply('❌ Could not read this group.'); }
  const seen = new Set(), rows = []; let inf = 0, total = 0;
  (m.participants || []).forEach(p => {
    const raw = [p.phoneNumber, p.jid, p.id, p.lid].filter(Boolean); let u = null;
    for (const id of raw) { const x = db.data.users[db.resolve(id)]; if (x) { u = x; break; } }
    if (!u || !u.hunter || !u.hunter.v || seen.has(u.id)) return; seen.add(u.id);
    if (H.mon(u) || H.isCreator(u)) { inf++; return; }
    const pool = u.hunter.manaPool || 0; total += pool; rows.push({ u, pool });
  });
  rows.sort((a, b) => b.pool - a.pool);
  const avg = rows.length ? Math.round(total / rows.length) : 0, fmt = n => Number(n).toLocaleString('en-US');
  const lines = ['👥 Members: ' + (m.participants || []).length + ' · registered hunters: ' + (rows.length + inf), '🔵 Total mana: *' + fmt(total) + ' MP*' + (inf ? ' + ∞ from ' + inf + ' Monarch/Ruler/Creator' + (inf > 1 ? 's' : '') : ''), '📊 Average hunter: ' + fmt(avg) + ' MP'];
  const top = rows.slice(0, 5).map((x, i) => (i + 1) + '. ' + x.u.name + ' · ' + fmt(x.pool) + ' MP');
  return c.reply(box('🔵', 'mana of ' + (m.subject || 'this group'), lines.concat(rows.length ? ['', '🏆 Strongest mana pools:'].concat(top) : ['', 'No registered hunters here yet. Use .registerall.'])));
}, 'Total mana of this group chat (all registered hunters in it)');
