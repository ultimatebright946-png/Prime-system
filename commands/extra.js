'use strict';
// Hunter Association, W.A.T. Friday, awakening, shadow army, guild bank and guild wars.
const reg = require('../lib/registry'), db = require('../lib/db'), H = require('../lib/hunter'), X = require('../lib/extra'), G = require('../lib/guilds'), RM = require('../lib/realm');
const box = (icon, title, lines) => '╭━━〔 ' + icon + ' ' + title + ' 〕━━┈⊷\n' + lines.map(l => '┃ ' + l).join('\n') + '\n╰━━━━━━━━━━━━┈⊷';
const fmt = n => Number(n).toLocaleString('en-US');
const dur = ms => { const m = Math.ceil(ms / 60000); return m >= 1440 ? Math.floor(m / 1440) + 'd ' + Math.floor(m % 1440 / 60) + 'h' : m >= 60 ? Math.floor(m / 60) + 'h ' + (m % 60) + 'm' : m + 'm'; };

// ---------- Hunter Association ----------
reg.add(['association', 'hunterassociation', 'branch'], 'ASSOCIATION', c => {
  const mine = X.countryOf(c.u), bs = X.branches().slice(0, 10), my = X.board(mine, 5);
  return c.reply(box('🏛️', 'HUNTER ASSOCIATION', ['Your branch: *' + mine + '*' + (X.greatestOf(c.u) ? ' 👑 Greatest Hunter' : ''), '', '*Top branches*'].concat(bs.map((b, i) => (i + 1) + '. ' + b.country + ' (' + b.count + ') · ' + b.greatest.name + ' · ' + fmt(b.power)), ['', '*Your branch top 5*'], my.map((x, i) => (i + 1) + '. ' + x.u.name + ' · ' + fmt(x.p)))) + '\nUse .nationalboard <country> · .greatest · .setcountry <name>');
}, 'Country-based Hunter Association', { usage: 'association' });
reg.add(['nationalboard', 'natboard', 'countryboard'], 'ASSOCIATION', c => {
  const q = c.full || X.countryOf(c.u), l = X.board(q, 10); if (!l.length) return c.reply('No hunters found in *' + q + '*.');
  return c.reply(box('🌍', 'NATIONAL BOARD · ' + q.toUpperCase(), l.map((x, i) => (i + 1) + '. ' + x.u.name + ' · Lv' + x.u.level + ' · ' + H.rankOf(x.u).name + ' · ⚡' + fmt(x.p))));
}, 'Top hunters of a country', { usage: 'nationalboard [country]' });
reg.add(['greatest', 'greatesthunter'], 'ASSOCIATION', c => {
  const bs = X.branches(); if (!bs.length) return c.reply('No hunters registered yet.');
  const w = bs[0]; return c.reply(box('👑', 'GREATEST HUNTERS', ['*World:* ' + w.greatest.name + ' (' + w.country + ') ⚡' + fmt(w.power), ''].concat(bs.slice(0, 15).map(b => '🇺🇳 ' + b.country + ': *' + b.greatest.name + '* ⚡' + fmt(b.power)))));
}, 'Greatest Hunter of every country', { usage: 'greatest' });
reg.add(['setcountry'], 'ASSOCIATION', c => c.reply((r => (r.ok ? '✅ ' : '❌ ') + r.msg)(X.setCountry(c.u, c.full))), 'Choose your Hunter Association branch', { usage: 'setcountry <country>' });

// ---------- W.A.T. Friday ----------
reg.add(['wat', 'watfriday', 'friday'], 'ASSOCIATION', c => {
  const on = X.isWat(); return c.reply(box('🕕', 'W.A.T. FRIDAY', [on ? '🟢 *LIVE NOW* — double XP and S/A gates are open!' : '⏳ Opens in *' + dur(X.untilWat()) + '*', 'Every Friday, 18:00-21:00 West Africa Time.', 'Double XP for 3 hours and a gate in every registered group.']));
}, 'Weekly Friday event (West Africa Time)', { usage: 'wat' });

// ---------- Awakening ----------
reg.add(['awakening', 'trials'], 'HUNTER', c => {
  const a = X.awakening(c.u); return c.reply(box('🌑', 'AWAKENING', a.awakened ? ['✅ You have awakened. Extraction and the shadow army are yours.'] : a.st.map(x => (x.done ? '✅ ' : '⬜ ') + x.q.t).concat(['', a.ready ? 'All trials done! Use *.awaken*' : 'Complete every trial, then use .awaken'])));
}, 'Awakening quests', { usage: 'awakening' });
reg.add(['awaken'], 'HUNTER', c => { const r = X.awaken(c.u); return c.reply(r.ok ? r.msg : '❌ ' + r.msg); }, 'Complete your awakening', { usage: 'awaken' });
reg.add(['extract', 'rally', 'recruit'], 'HUNTER', c => { const r = X.extract(c.u); return c.reply(r.ok ? r.msg : '❌ ' + r.msg); }, 'Recruit a fallen enemy into your army (Monarchs and Rulers)', { usage: 'rally' });
reg.add(['army', 'shadows'], 'HUNTER', c => {
  const s = X.seatFor(c.u); if (!s) return c.reply('🔒 Only Monarchs and Rulers command armies. Each seat has its own: Shadow Monarch → Shadow Army, Dragon Monarch → Dragon Host, Iron Body Monarch → Iron Vanguard…');
  const h = H.of(c.u), sub = (c.args[0] || '').toLowerCase();
  if (sub === 'release') { const i = Number(c.args[1]) - 1, u = (h.shadows || [])[i]; if (!u) return c.reply('❌ Use .army release <number>'); h.shadows.splice(i, 1); db.save(); return c.reply('🌑 ' + u.name + ' is dismissed from the ' + s.army.name + '.'); }
  const l = h.shadows || []; return c.reply(box(s.kind === 'ruler' ? '👑' : '🌑', s.army.name.toUpperCase(), l.length ? l.map((x, i) => (i + 1) + '. ' + x.name + ' · ⚡' + x.power + ' · from ' + x.from).concat(['', 'Units: ' + l.length + '/' + X.armyCap(c.u) + ' (hard maximum ' + X.ARMY_MAX + ')', 'Total power: ' + fmt(X.armyPower(c.u)) + ' (adds to your STR/DEF and combat power)']) : ['Empty. ' + s.army.units + '.', 'Clear a dungeon, then use ' + (s.id === 'shadow' ? '.arise' : '.rally') + '.']));
}, 'Your Monarch/Ruler army', { usage: 'army [release <n>]' });

// ---------- Guild bank and guild wars ----------
const bankOf = g => (g.bank = g.bank || 0);
reg.add(['guildbank', 'gbank'], 'GUILD', c => { const g = G.mine(c.u); if (!g) return c.reply('❌ Join a guild first.'); return c.reply(box('🏦', 'GUILD BANK · ' + g.name, ['Balance: *' + fmt(bankOf(g)) + ' Gold*', 'Deposit: .guilddeposit <amount>', 'Withdraw (master): .guildwithdraw <amount>', 'War record: ' + (g.warWins || 0) + 'W / ' + (g.warLosses || 0) + 'L'])); }, 'Guild bank balance', { usage: 'guildbank' });
reg.add(['guilddeposit', 'gdeposit'], 'GUILD', c => {
  const g = G.mine(c.u); if (!g) return c.reply('❌ Join a guild first.'); const n = Math.floor(Number(c.args[0])); if (!(n >= 1) || n > 1e9) return c.reply('❌ Enter an amount.'); if (c.u.coins < n) return c.reply('❌ You only have ' + fmt(c.u.coins) + ' Gold.');
  const debt = require('../lib/loan').blocked(c.u); if (debt) return c.reply('❌ ' + debt);
  db.money(c.u, -n, 'guildbank', 'Deposit to ' + g.name); g.bank = bankOf(g) + n; db.save(); return c.reply('🏦 Deposited ' + fmt(n) + ' Gold. Bank: ' + fmt(g.bank));
}, 'Deposit into the guild bank', { usage: 'guilddeposit <amount>' });
reg.add(['guildwithdraw', 'gwithdraw'], 'GUILD', c => {
  const g = G.mine(c.u); if (!g) return c.reply('❌ Join a guild first.'); if (g.owner !== c.u.id) return c.reply('❌ Only the guild master can withdraw.'); const n = Math.floor(Number(c.args[0])); if (!(n >= 1) || n > bankOf(g)) return c.reply('❌ The bank holds ' + fmt(bankOf(g)) + ' Gold.');
  g.bank -= n; db.money(c.u, n, 'guildbank', 'Withdraw from ' + g.name); db.save(); return c.reply('🏦 Withdrew ' + fmt(n) + ' Gold. Bank: ' + fmt(g.bank));
}, 'Guild master withdraws from the bank', { usage: 'guildwithdraw <amount>' });
const strength = g => G.pub(g).top.length ? Object.values(db.data.users).filter(u => u.guildId === g.id && !RM.staff(u)).map(u => H.power(u)).sort((a, b) => b - a).slice(0, 10).reduce((a, b) => a + b, 0) : 0;
reg.add(['guildwar', 'gwar'], 'GUILD', c => {
  const mine = G.mine(c.u); if (!mine) return c.reply('❌ Join a guild first.'); if (mine.owner !== c.u.id) return c.reply('❌ Only the guild master can declare war.');
  if (!c.full) return c.reply('Use: .guildwar <guild name> <stake>  (stake comes from both banks)');
  const stakeArg = Math.floor(Number(c.args[c.args.length - 1])), name = (stakeArg >= 0 && c.args.length > 1 ? c.args.slice(0, -1) : c.args).join(' ');
  const t = G.find(name); if (!t) return c.reply('❌ No guild named *' + name + '*.'); const tg = t.id ? t : G.mine({ guildId: t.id }); if (!tg || tg.id === mine.id) return c.reply('❌ Pick a different guild.');
  const now = Date.now(); if (mine.warAt && now - mine.warAt < 6 * 3600000) return c.reply('⏳ Your guild rests for ' + dur(6 * 3600000 - (now - mine.warAt)) + ' after a war.');
  const stake = Math.max(0, Math.min(stakeArg >= 0 ? stakeArg : 0, bankOf(mine), bankOf(tg), 5e6));
  const a = strength(mine) * (0.8 + Math.random() * 0.4), b = strength(tg) * (0.8 + Math.random() * 0.4), win = a >= b; mine.warAt = now;
  const [w, l] = win ? [mine, tg] : [tg, mine]; w.warWins = (w.warWins || 0) + 1; l.warLosses = (l.warLosses || 0) + 1; l.bank = bankOf(l) - stake; w.bank = bankOf(w) + stake; w.xp = (w.xp || 0) + 500 + stake / 10; db.save();
  return c.reply(box('⚔️', 'GUILD WAR', ['*' + mine.name + '* ⚡' + fmt(Math.round(a)) + '  vs  *' + tg.name + '* ⚡' + fmt(Math.round(b)), '🏆 Winner: *' + w.name + '*', stake ? 'Spoils: ' + fmt(stake) + ' Gold from the loser\'s bank' : 'No stake was set.']));
}, 'Guild master declares war on another guild', { usage: 'guildwar <guild> [stake]' });

// owner currency aliases: .addcurrency / .addgold / .addmoney work like .addgeo
['addcurrency', 'addgold', 'addmoney'].forEach(n => reg.add(n, 'OWNER', c => reg.get('addgeo').fn(c), 'Owner: add currency to yourself or a player', { owner: true, usage: n + ' <amount> [player]' }));
