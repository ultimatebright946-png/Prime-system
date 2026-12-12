'use strict';
// Monarch/Ruler powers + extra Solo Leveling commands.
const reg = require('../lib/registry'), db = require('../lib/db'), H = require('../lib/hunter'), MON = require('../lib/monarchs'), RO = require('../lib/roles'), RM = require('../lib/realm');
const C = require('../lib/combat'), X = require('../lib/extra'), R = require('../lib/rpg'), P = require('../lib/powers');
const box = (icon, title, lines) => '╭━━〔 ' + icon + ' ' + title + ' 〕━━┈⊷\n' + lines.map(l => '┃ ' + l).join('\n') + '\n╰━━━━━━━━━━━━┈⊷';
const isCreator = c => !!(c.isOwner || (c.u && RO.isOwner(c.u)));
const fmt = n => Number(n).toLocaleString('en-US');

// ---- run one power ----
function use(c, p) {
  if (!P.canUse(c.u, p, isCreator(c))) return c.reply(P.denied(p));
  const h = H.of(c.u);
  if (C.fightOf(c.u)) { const r = C.act(c.u, 'power', p); return c.reply(r.text); }
  // out of combat
  h.pcd = h.pcd || {}; const left = (h.pcd[p.id] || 0) - Date.now(); if (left > 0) return c.reply('⏳ ' + p.name + ' is recharging (' + Math.ceil(left / 1000) + 's).');
  if (p.heal || p.shield) { h.pcd[p.id] = Date.now() + 120000; try { c.u.rpg.hp = Math.min(R.stats(c.u).hp, (c.u.rpg.hp || 0) + Math.round(R.stats(c.u).hp * (p.heal || 0.2))); } catch (e) {} db.save(); return c.reply('「' + P.seatOf(p.seat).title.toUpperCase() + '」\n' + p.name + ' washes over ' + c.u.name + '. ' + p.line + '\nHP restored.'); }
  return c.reply('⚔️ *' + p.name + '* needs an enemy. Start a fight (*.fight*, *.survival* or *.pvp @player*) and use it there.');
}
// every power by its own name (skipping names that already belong to another command), plus .power <name>
P.POWERS.forEach(p => { if (p.slug !== 'arise' && !reg.has(p.slug)) reg.add([p.slug], 'POWERS', c => use(c, p), p.name + ' (' + P.seatOf(p.seat).title + ' only)', { usage: p.slug }); });
reg.add(['power', 'usepower'], 'POWERS', c => {
  const q = c.full; if (!q) { const l = P.minePowers(c.u); return c.reply(l.length ? box('👑', 'YOUR POWERS', l.map(p => '.' + (p.slug === 'arise' ? 'arise' : p.slug) + ' — ' + p.name + (p.ult ? ' ★' : ''))) : '🔒 You hold no Monarch or Ruler seat, so you have no powers. See *.powers*.'); }
  const p = P.byName(q); if (!p) return c.reply('❌ No such power. See *.powers*.'); return p.slug === 'arise' ? reg.get('arise').fn(c) : use(c, p);
}, 'Use one of your Monarch/Ruler powers', { usage: 'power <name>' });
reg.add(['powers', 'monarchpowers'], 'POWERS', c => {
  if (!c.full && !MON.seatOf(c.u)) return c.reply(skillBox('monarch') + '\n\n' + skillBox('ruler'));
  const q = c.full ? MON.find(c.full) : null, seats = q ? [q] : (MON.seatOf(c.u) ? [MON.seatOf(c.u)] : MON.SEATS);
  return c.reply(box('👑', q || MON.seatOf(c.u) ? seats[0].title.toUpperCase() + ' POWERS' : 'MONARCH & RULER POWERS', [].concat(...seats.map(s => (seats.length > 1 ? ['— ' + s.title + ' —'] : []).concat(P.POWERS.filter(p => p.seat === s.id).map(p => '• ' + p.name + (p.ult ? ' ★ ult' : '') + (seats.length === 1 ? '  (.' + p.slug + ')' : ''))))).concat(['', 'Each power can only be used by its own Monarch/Ruler.'])));
}, 'List Monarch/Ruler powers', { usage: 'powers [title]' });

// ---- ARISE: Shadow Monarch only ----
reg.add(['arise'], 'POWERS', c => {
  const p = P.POWERS.find(x => x.seat === 'shadow' && x.slug === 'arise'); if (!P.canUse(c.u, p, isCreator(c))) return c.reply('🔒 *Arise* belongs to the *Shadow Monarch* alone. Other hunters use *.extract* once they awaken.');
  const h = H.of(c.u);
  if (C.fightOf(c.u)) return c.reply(C.act(c.u, 'power', Object.assign({}, p, { pct: 0.3, drain: 1, status: 'bleed', line: '"Arise." Shadow soldiers pour from the dark.' })).text);
  const r = X.extract(c.u, true); return c.reply(r.ok ? '「SHADOW MONARCH」\n' + r.msg + '\nArmy: ' + (h.shadows || []).length + ' shadows · ' + fmt(X.armyPower(c.u)) + ' power' : '❌ ' + r.msg);
}, 'Arise (Shadow Monarch only): raise a fallen enemy, or call the army in battle', { usage: 'arise' });

// ---- Daily Quest (the Player's quest) ----
const DQ = ['100 push-ups', '100 sit-ups', '100 squats', 'a 10 km run'];
reg.add(['dailyquest', 'dq'], 'SYSTEM', c => {
  const h = H.of(c.u), today = new Date(Date.now() + 3600000).toISOString().slice(0, 10), y = new Date(Date.now() + 3600000 - 86400000).toISOString().slice(0, 10);
  const dq = h.dq = h.dq || { streak: 0, last: null };
  if ((c.args[0] || '').toLowerCase() !== 'complete') return c.reply(box('📜', 'DAILY QUEST', ['「Getting Ready to Become Strong」', ...DQ.map(x => '⬜ ' + x), '', dq.last === today ? '✅ Already completed today. Streak: ' + dq.streak : 'Do them in real life, then send *.dailyquest complete*', 'Skip a day and the streak breaks (Penalty Zone).']));
  if (dq.last === today) return c.reply('✅ You already completed today\'s quest. Come back tomorrow.');
  dq.streak = dq.last === y ? dq.streak + 1 : 1; dq.last = today; const bonus = Math.min(dq.streak, 30), xp = 60 + bonus * 8, gold = 40 + bonus * 5;
  R.gainXp(c.u, xp); db.money(c.u, gold, 'dailyquest', 'Daily quest'); db.save();
  return c.reply('「QUEST COMPLETE」\n' + DQ.join(', ') + '\n\n✨ +' + xp + ' XP · 🪙 +' + gold + ' Gold\n🔥 Streak: ' + dq.streak + ' day' + (dq.streak > 1 ? 's' : '') + (dq.streak >= 7 ? ' (the System is watching)' : ''));
}, 'The Player\'s daily quest with a streak bonus', { usage: 'dailyquest [complete]' });

// ---- Lore ----
const LORE = {
  jinwoo: ['Sung Jinwoo', 'The weakest E-Rank hunter who became the Shadow Monarch. Leveled alone through the System and raised an army that ended a war between Monarchs and Rulers.'],
  igris: ['Igris', 'The Blood-Red Commander, Jinwoo\'s first elite knight. Absolutely loyal. Kneel.'], beru: ['Beru', 'The Ant King. Once Jinwoo\'s enemy, now his strongest and most devoted shadow.'],
  bellion: ['Bellion', 'The Grand Marshal of the Shadows. Commands the army of the Shadow Monarch.'], tusk: ['Tusk', 'The orc shaman High Orc. A shadow of great power and a fierce spellcaster.'],
  iron: ['Iron', 'A knight shadow who once was a thug, raised to guard Jinwoo\'s side.'], tank: ['Tank', 'The bear shadow that serves as the army\'s mountain.'], kaisel: ['Kaisel', 'The sky dragon shadow, Jinwoo\'s mount and flying ally.'],
  haein: ['Cha Hae-In', 'S-Rank hunter of the Hunters Guild. Sword master who can sense Jinwoo\'s aura.'], goto: ['Goto Ryuji', 'Japan\'s S-Rank and the Hunter Association\'s Japanese guild master.'],
  thomas: ['Thomas Andre', 'The American national-level hunter called Goliath. A giant who tests the strong.'], baruka: ['Baruka', 'The Elf shaman. Healer, shapeshifter and the first Elf shadow of Jinwoo.'],
  antares: ['Antares', 'The Dragon Monarch. Ruler of all dragons and the greatest threat to the humans.'], system: ['The System', 'The Player\'s power. Gives quests, levels, stats and the right to command shadows.'],
};
reg.add(['lore', 'sololeveling', 'sl'], 'SYSTEM', c => {
  const q = P.slug(c.full), k = Object.keys(LORE).find(x => x === q || P.slug(LORE[x][0]).indexOf(q) === 0 && q);
  if (!k) return c.reply(box('📖', 'LORE', ['Use: .lore <name>', Object.keys(LORE).join(' · '), '', 'Monarchs and Rulers: .seat <name>']));
  return c.reply(box('📖', LORE[k][0].toUpperCase(), [LORE[k][1]]));
}, 'Solo Leveling character lore', { usage: 'lore <name>' });

// ---- Army war: Monarchs and Rulers (and the Creator) march their armies against each other ----
const warPower = u => { const gm = MON.marshalFor(u); return X.armyPower(u) + H.power(u) * 0.5 + (gm ? H.power(gm) * 0.5 : 0); };
reg.add(['armywar', 'shadowwar'], 'HUNTER', c => {
  if (!X.seatFor(c.u)) return c.reply('🔒 Only Monarchs, Rulers and the Creator can lead an army to war.');
  const t = c.target && c.target(); if (!t) return c.reply('Tag a Monarch or Ruler: .armywar @player');
  const o = db.getUser(db.resolve(t)); if (o.id === c.u.id) return c.reply('You cannot war with yourself.');
  if (!X.seatFor(o)) return c.reply('⚔️ ' + o.name + ' is not a Monarch or a Ruler. Armies only march against other Monarchs and Rulers.');
  const h = H.of(c.u), ho = H.of(o), me = isCreator(c);
  if (!me && Date.now() < (h.warCd || 0)) return c.reply('⏳ Your army is resting (' + Math.ceil((h.warCd - Date.now()) / 60000) + ' min).');
  if (!(h.shadows || []).length) return c.reply('🌑 You have no army. Clear a dungeon, then use .arise / .rally to recruit units.');
  X.armyPower(c.u); X.armyPower(o); const a = warPower(c.u), b = warPower(o); h.warCd = Date.now() + 600000;
  const win = a * (0.8 + Math.random() * 0.4) >= b * (0.8 + Math.random() * 0.4), sa = X.seatFor(c.u), sb = X.seatFor(o), ga = MON.marshalFor(c.u), gb = MON.marshalFor(o);
  const pts = 10 + Math.round(Math.min(40, (win ? b : a) / Math.max(1, win ? a : b) * 10));
  h.armyWins = (h.armyWins || 0) + (win ? 1 : 0); h.armyLosses = (h.armyLosses || 0) + (win ? 0 : 1);
  ho.armyWins = (ho.armyWins || 0) + (win ? 0 : 1); ho.armyLosses = (ho.armyLosses || 0) + (win ? 1 : 0);
  (win ? h : ho).warPts = ((win ? h : ho).warPts || 0) + pts; db.save();
  const side = (u, s, g, p) => '🌑 *' + u.name + '* · ' + s.army.name + ' (' + Math.min(X.ARMY_MAX, (H.of(u).shadows || []).length) + '/' + X.ARMY_MAX + ')' + (g ? ' · Grand Marshal ' + g.name : '') + '\n   ⚡ ' + fmt(Math.round(p));
  return c.reply('「ARMY WAR」\n\n' + side(c.u, sa, ga, a) + '\n⚔️ vs\n' + side(o, sb, gb, b) + '\n\n' + (win ? '🏆 ' + c.u.name + '\'s army wins! +' + pts + ' war points' : '💀 ' + o.name + '\'s army holds the field! +' + pts + ' war points') + '\nSee the ranking: .mrlb', [t]);
}, 'Monarchs and Rulers send their armies against each other', { usage: 'armywar @player' });
reg.add(['mrlb', 'monarchlb', 'rulerlb'], 'HUNTER', c => {
  const seats = MON.SEATS.map(s => ({ s, u: MON.holderOf(s.id) })).filter(x => x.u);
  seats.sort((x, y) => { const a = H.of(x.u), b = H.of(y.u); return (b.warPts || 0) - (a.warPts || 0) || (b.armyWins || 0) - (a.armyWins || 0) || X.armyPower(y.u) - X.armyPower(x.u); });
  const md = ['🥇', '🥈', '🥉'];
  const rows = (seats.length ? seats.slice(0, 18).map((x, i) => (md[i] || (i + 1) + '.') + ' ' + (x.s.kind === 'monarch' ? '🜲 ' : '🜚 ') + x.u.name + ' · ' + x.s.title + '\n    🏆 ' + (H.of(x.u).armyWins || 0) + 'W/' + (H.of(x.u).armyLosses || 0) + 'L · 🎖️ ' + (H.of(x.u).warPts || 0) + ' pts · 🌑 ' + Math.min(X.ARMY_MAX, (H.of(x.u).shadows || []).length) + '/' + X.ARMY_MAX + ' units · ⚡ ' + fmt(Math.round(warPower(x.u)))) : ['No Monarchs or Rulers are seated yet.']).concat(['', 'Ranked by war points from .armywar. The normal .lb is separate.']);
  return c.reply(box('🜲', 'monarch & ruler leaderboard', rows));
}, 'Leaderboard of Monarchs and Rulers (separate from .lb)');

// ---- which copy of the bot answered? (two copies running = two different menus) ----
reg.add(['version', 'host', 'whoami'], 'SYSTEM', c => c.reply(box('🖥️', 'THIS COPY OF THE BOT', ['Version: v17', 'Host: ' + (process.env.RENDER ? 'Render' : process.env.VERCEL ? 'Vercel' : process.env.RAILWAY_ENVIRONMENT ? 'Railway' : 'PC/VPS') + ' (' + require('os').hostname() + ')', 'Uptime: ' + Math.floor(process.uptime() / 60) + ' min', 'If two different answers come back, TWO copies are running. Stop the older one.'])), 'Show which copy of the bot is answering', { usage: 'version' });

// ---------- Monarch skills and Ruler skills, listed apart ----------
const skillBox = kind => box(kind === 'ruler' ? '🜚' : '🜲', kind === 'ruler' ? 'RULER SKILLS' : 'MONARCH SKILLS', [].concat(...MON.SEATS.filter(s => s.kind === kind).map(s => ['▸ *' + s.title + '* (' + s.name + ')'].concat(P.POWERS.filter(p => p.seat === s.id).map(p => '   • ' + p.name + (p.ult ? ' ★' : '') + '  .' + p.slug)))).concat(['', 'Each skill can only be used by its own seat.']));
reg.add(['monarchskills', 'mskills'], 'POWERS', c => c.reply(skillBox('monarch')), 'Skills of the 9 Monarchs');
reg.add(['rulerskills', 'rskills'], 'POWERS', c => c.reply(skillBox('ruler')), 'Skills of the 9 Rulers');
