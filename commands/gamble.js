'use strict';
// Gambling with in-game Yul only. Every command here runs only inside the official gamble group (lib/gamblegc.js).
const reg = require('../lib/registry'), db = require('../lib/db'), G = require('../lib/gamblegc'), C = require('../lib/cardgame'), L = require('../lib/loan');
const P = process.env.PREFIX || '.';
const MIN = 10, MAX = () => Number(process.env.GAMBLE_MAX_BET || 100000), TICKET = 500;
const rand = C.rand;
function parseBet(c, v) {
  const x = String(v || '').toLowerCase().replace(/[,_]/g, '');
  if (x === 'all') return Math.min(c.u.coins, MAX());
  return /^\d+(\.\d+)?k$/.test(x) ? Math.round(parseFloat(x) * 1000) : /^\d+$/.test(x) ? Number(x) : 0;
}
// checks the stake; returns it, or null after replying with the reason
function stake(c, v, use) {
  if (L.overdue(c.u)) { c.reply('⛔ Your loan is overdue. Repay it before gambling (' + P + 'debt).'); return null; }
  const n = parseBet(c, v);
  if (!(n >= MIN) || n > MAX() || n > c.u.coins) { c.reply('Use: ' + P + use + '\nBet ' + MIN + ' to ' + MAX() + ' Yul. You have ' + c.u.coins + '.'); return null; }
  return n;
}
const take = (u, n, note) => db.money(u, -n, 'gamble', note);
const pay = (u, n, note) => { if (n > 0) db.money(u, Math.floor(n), 'gamble', note); };
// one-shot game: the stake leaves, the payout (stake included) comes back
function settle(c, bet, mult, name, text) {
  take(c.u, bet, name + ' bet'); const back = Math.floor(bet * mult); pay(c.u, back, name + ' payout'); db.save();
  const net = back - bet;
  return c.reply(text + '\n' + (net > 0 ? '✅ Won *' + net + '* Yul' : net < 0 ? '❌ Lost *' + -net + '* Yul' : '➖ Stake returned') + '\n💰 ' + c.u.coins + ' Yul');
}
const add = (names, fn, desc, usage) => reg.add(names, 'GAMBLE', G.only(fn), desc, { usage, platforms: ['whatsapp'] });

add(['slots', 'gamble'], c => {
  const bet = stake(c, c.args[0], 'slots 100'); if (!bet) return;
  const S = ['🍒', '🔔', '💎', '⚔️', '🐝'], r = [0, 1, 2].map(() => S[rand(5)]);
  const m = r[0] === r[1] && r[1] === r[2] ? 5 : (r[0] === r[1] || r[1] === r[2] || r[0] === r[2]) ? 1.5 : 0;
  return settle(c, bet, m, 'Slots', '🎰 ' + r.join(' '));
}, 'Slot machine', 'slots <bet>');
add(['coinflip', 'cf'], c => {
  const side = /^h/i.test(c.args[1] || '') ? 'heads' : /^t/i.test(c.args[1] || '') ? 'tails' : null;
  if (!side) return c.reply('Use: ' + P + 'coinflip 100 heads');
  const bet = stake(c, c.args[0], 'coinflip 100 heads'); if (!bet) return;
  const r = rand(2) ? 'heads' : 'tails';
  return settle(c, bet, r === side ? 1.95 : 0, 'Coinflip', '🪙 *' + r.toUpperCase() + '* (you chose ' + side + ')');
}, 'Coin flip, pays x1.95', 'coinflip <bet> <heads|tails>');
add(['gdice', 'betdice'], c => {
  const n = Number(c.args[1]); if (!(Number.isInteger(n) && n >= 1 && n <= 6)) return c.reply('Use: ' + P + 'gdice 100 4');
  const bet = stake(c, c.args[0], 'gdice 100 4'); if (!bet) return;
  const r = 1 + rand(6); return settle(c, bet, r === n ? 5.5 : 0, 'Dice', '🎲 Rolled *' + r + '* (you chose ' + n + ')');
}, 'Guess the dice, pays x5.5', 'gdice <bet> <1-6>');
const RED = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];
add(['roulette', 'rl'], c => {
  const q = (c.args[1] || '').toLowerCase(), num = /^\d+$/.test(q) && +q <= 36 ? +q : null;
  if (num === null && ['red', 'black', 'even', 'odd', 'green'].indexOf(q) === -1) return c.reply('Use: ' + P + 'roulette 100 <red|black|even|odd|green|0-36>');
  const bet = stake(c, c.args[0], 'roulette 100 red'); if (!bet) return;
  const r = rand(37), col = r === 0 ? 'green' : RED.indexOf(r) > -1 ? 'red' : 'black';
  let m = 0; if (num !== null) m = r === num ? 36 : 0; else if (q === 'green') m = r === 0 ? 36 : 0; else if (q === 'red' || q === 'black') m = col === q ? 2 : 0; else m = r && (r % 2 === 0 ? 'even' : 'odd') === q ? 2 : 0;
  return settle(c, bet, m, 'Roulette', '🎡 *' + r + '* ' + (col === 'red' ? '🔴' : col === 'black' ? '⚫' : '🟢'));
}, 'Roulette', 'roulette <bet> <pick>');
add(['wheel', 'spin'], c => {
  const bet = stake(c, c.args[0], 'wheel 100'); if (!bet) return;
  const W = [0, 0, 0, 0.5, 0.5, 1, 1.5, 2, 3, 0], m = W[rand(W.length)];
  return settle(c, bet, m, 'Wheel', '🎡 The wheel stops on *x' + m + '*');
}, 'Wheel of fortune (up to x3)', 'wheel <bet>');
add(['crash'], c => {
  const t = Number(String(c.args[1] || '').replace(/x/i, '')); if (!(t >= 1.1 && t <= 20)) return c.reply('Use: ' + P + 'crash 100 2.5  (target 1.1 to 20)');
  const bet = stake(c, c.args[0], 'crash 100 2.5'); if (!bet) return;
  const at = Math.max(1, Math.floor(95 / (1 - rand(1000000) / 1000000)) / 100);
  return settle(c, bet, at >= t ? t : 0, 'Crash', '🚀 Crashed at *x' + at.toFixed(2) + '* (your target x' + t + ')');
}, 'Pick a target before the rocket crashes', 'crash <bet> <target>');
add(['horserace', 'horse'], c => {
  const n = Number(c.args[1]); if (!(Number.isInteger(n) && n >= 1 && n <= 5)) return c.reply('Use: ' + P + 'horserace 100 3  (horses 1 to 5)');
  const bet = stake(c, c.args[0], 'horserace 100 3'); if (!bet) return;
  const w = 1 + rand(5), track = [1, 2, 3, 4, 5].map(h => h + ' ' + (h === w ? '🏁🐎' : '·'.repeat(1 + rand(5)) + '🐎')).join('\n');
  return settle(c, bet, w === n ? 4.7 : 0, 'Horse race', track + '\nHorse *' + w + '* wins!');
}, 'Horse race, pays x4.7', 'horserace <bet> <1-5>');
add(['scratch'], c => {
  const bet = stake(c, c.args[0], 'scratch 100'); if (!bet) return;
  const x = rand(100), m = x < 1 ? 20 : x < 5 ? 5 : x < 20 ? 2 : x < 40 ? 1 : 0;
  const s = m === 20 ? '👑👑👑' : m === 5 ? '💎💎💎' : m === 2 ? '⚔️⚔️⚔️' : m === 1 ? '🪙🪙🪙' : '💀🪙⚔️';
  return settle(c, bet, m, 'Scratch', '🎟️ ' + s);
}, 'Scratch ticket (up to x20)', 'scratch <bet>');

// ---------- card games (the hand is saved on the player, so a restart never loses a stake) ----------
const games = u => u.games || (u.games = {});
const bjView = (g, open) => '🃏 *BLACKJACK* (bet ' + g.bet + ')\nDealer: ' + (open ? C.hand(g.d) + ' = ' + C.total(g.d) : C.show(g.d[0]) + ' [??]') + '\nYou: ' + C.hand(g.p) + ' = ' + C.total(g.p);
function bjEnd(c, g) {
  const p = C.total(g.p); if (p <= 21) while (C.total(g.d) < 17) g.d.push(g.deck.pop());
  const d = C.total(g.d), natural = p === 21 && g.p.length === 2, dn = d === 21 && g.d.length === 2;
  const back = p > 21 ? 0 : natural && !dn ? Math.floor(g.bet * 2.5) : dn && !natural ? 0 : d > 21 || p > d ? g.bet * 2 : p === d ? g.bet : 0;
  delete games(c.u).bj; pay(c.u, back, 'Blackjack payout'); db.save();
  return c.reply(bjView(g, true) + '\n\n' + (back > g.bet ? '✅ You win *' + (back - g.bet) + '* Yul' : back === g.bet ? '➖ Push, stake returned' : '❌ You lose *' + g.bet + '* Yul'));
}
add(['blackjack', 'bj'], c => {
  const old = games(c.u).bj; if (old) return c.reply(bjView(old) + '\n\n' + P + 'hit · ' + P + 'stand · ' + P + 'double');
  const bet = stake(c, c.args[0], 'blackjack 100'); if (!bet) return;
  take(c.u, bet, 'Blackjack bet'); const deck = C.deck(), g = { bet, deck, p: [deck.pop(), deck.pop()], d: [deck.pop(), deck.pop()] }; games(c.u).bj = g; db.save();
  if (C.total(g.p) === 21 || C.total(g.d) === 21) return bjEnd(c, g);
  return c.reply(bjView(g) + '\n\n' + P + 'hit · ' + P + 'stand · ' + P + 'double');
}, 'Blackjack against the dealer', 'blackjack <bet>');
const withBj = fn => c => { const g = games(c.u).bj; return g ? fn(c, g) : c.reply('No hand running. Start with ' + P + 'blackjack 100'); };
add(['hit'], withBj((c, g) => { g.p.push(g.deck.pop()); db.save(); return C.total(g.p) >= 21 ? bjEnd(c, g) : c.reply(bjView(g) + '\n\n' + P + 'hit · ' + P + 'stand'); }), 'Blackjack: take a card', 'hit');
add(['stand'], withBj(bjEnd), 'Blackjack: hold your hand', 'stand');
add(['double', 'doubledown'], withBj((c, g) => { if (g.p.length !== 2) return c.reply('You can only double on your first two cards.'); if (c.u.coins < g.bet) return c.reply('You need ' + g.bet + ' more Yul to double.'); take(c.u, g.bet, 'Blackjack double'); g.bet *= 2; g.p.push(g.deck.pop()); return bjEnd(c, g); }), 'Blackjack: double the bet, take one card', 'double');

add(['highlow', 'hilo'], c => {
  const old = games(c.u).hl; if (old) return c.reply('🃏 Card: ' + C.show(old.card) + ' · pot ' + old.pot + '\n' + P + 'higher · ' + P + 'lower · ' + P + 'cashout');
  const bet = stake(c, c.args[0], 'highlow 100'); if (!bet) return;
  take(c.u, bet, 'High-low bet'); const deck = C.deck(), g = games(c.u).hl = { pot: bet, bet, deck, card: deck.pop(), n: 0 }; db.save();
  return c.reply('🃏 *HIGH OR LOW*\nCard: ' + C.show(g.card) + '\nPot: ' + g.pot + '\n' + P + 'higher or ' + P + 'lower (a tie loses)');
}, 'Guess if the next card is higher or lower', 'highlow <bet>');
function guess(c, up) {
  const g = games(c.u).hl; if (!g) return c.reply('Start with ' + P + 'highlow 100');
  const wins = g.deck.filter(x => (up ? x.r > g.card.r : x.r < g.card.r)).length;
  if (!wins) return c.reply('No card left can be ' + (up ? 'higher' : 'lower') + '. Choose the other one.');
  const odds = g.deck.length / wins, next = g.deck.pop(), ok = up ? next.r > g.card.r : next.r < g.card.r;
  if (!ok) { delete games(c.u).hl; db.save(); return c.reply('🃏 ' + C.show(next) + '\n❌ Wrong. You lost ' + g.bet + ' Yul.'); }
  g.pot = Math.min(g.bet * 20, Math.floor(g.pot * odds * 0.95)); g.card = next; g.n++; db.save();
  if (g.pot >= g.bet * 20 || g.deck.length < 2) return cashout(c);
  return c.reply('🃏 ' + C.show(next) + ' ✅\nPot: *' + g.pot + '*\n' + P + 'higher · ' + P + 'lower · ' + P + 'cashout');
}
function cashout(c) { const g = games(c.u).hl; if (!g) return c.reply('Nothing to cash out.'); if (!g.n) return c.reply('Make at least one guess first.'); delete games(c.u).hl; pay(c.u, g.pot, 'High-low cashout'); db.save(); return c.reply('💰 Cashed out *' + g.pot + '* Yul.'); }
add(['higher'], c => guess(c, true), 'High-low: next card is higher', 'higher');
add(['lower'], c => guess(c, false), 'High-low: next card is lower', 'lower');
add(['cashout'], cashout, 'High-low: take the pot', 'cashout');

add(['poker'], c => {
  const old = games(c.u).pk; if (old) return c.reply('🃏 ' + C.hand(old.h) + '\nKeep cards with ' + P + 'hold 1 3 (or ' + P + 'hold none)');
  const bet = stake(c, c.args[0], 'poker 100'); if (!bet) return;
  take(c.u, bet, 'Poker bet'); const deck = C.deck(), g = games(c.u).pk = { bet, deck, h: deck.splice(0, 5) }; db.save();
  return c.reply('🃏 *DRAW POKER* (bet ' + bet + ')\n' + C.hand(g.h) + '\n   1    2    3    4    5\n\nChoose the cards to keep: ' + P + 'hold 1 3  (or ' + P + 'hold none)');
}, 'Five card draw poker', 'poker <bet>');
add(['hold'], c => {
  const g = games(c.u).pk; if (!g) return c.reply('Start with ' + P + 'poker 100');
  if (!c.args.length) return c.reply('Use ' + P + 'hold 1 3, ' + P + 'hold all or ' + P + 'hold none');
  const a = c.full.toLowerCase(), keep = a === 'all' ? [1, 2, 3, 4, 5] : (a.match(/[1-5]/g) || []).map(Number);
  if (!keep.length && a !== 'none') return c.reply('Use ' + P + 'hold 1 3, ' + P + 'hold all or ' + P + 'hold none');
  g.h = g.h.map((x, i) => (keep.indexOf(i + 1) > -1 ? x : g.deck.pop())); const [name, m] = C.poker(g.h);
  delete games(c.u).pk; pay(c.u, g.bet * m, 'Poker payout'); db.save();
  return c.reply('🃏 ' + C.hand(g.h) + '\n*' + name + '*\n' + (m ? '✅ Paid ' + g.bet * m + ' Yul' : '❌ Lost ' + g.bet + ' Yul'));
}, 'Poker: choose cards to keep', 'hold <1-5|all|none>');

// ---------- lottery: a shared pot, drawn once a day (the first lottery command after the deadline draws it) ----------
const DAY = 86400000;
function lotto() {
  const w = db.data.world = db.data.world || {}; const l = w.lottery = w.lottery || { t: {}, ends: Date.now() + DAY, last: null };
  if (Date.now() < l.ends) return l;
  const ids = Object.keys(l.t), all = ids.reduce((s, i) => s + l.t[i], 0);
  if (all) { let x = rand(all), win = ids.find(i => (x -= l.t[i]) < 0); const u = db.getUser(win), prize = Math.floor(all * TICKET * 0.9); pay(u, prize, 'Lottery jackpot'); l.last = { name: u.name, prize }; }
  l.t = {}; l.ends = Date.now() + DAY; db.save(); return l;
}
add(['lottery', 'lotto'], c => {
  const l = lotto();
  if ((c.args[0] || '').toLowerCase() === 'buy') {
    if (L.overdue(c.u)) return c.reply('⛔ Your loan is overdue.');
    const n = Math.floor(Number(c.args[1] || 1)); if (!(n >= 1 && n <= 100)) return c.reply('Buy 1 to 100 tickets.');
    if (c.u.coins < n * TICKET) return c.reply('You need ' + n * TICKET + ' Yul.');
    take(c.u, n * TICKET, 'Lottery tickets'); l.t[c.u.id] = (l.t[c.u.id] || 0) + n; db.save();
  }
  const all = Object.values(l.t).reduce((s, x) => s + x, 0);
  return c.reply('🎫 *SYSTEM LOTTERY*\nPot: *' + Math.floor(all * TICKET * 0.9) + '* Yul\nYour tickets: ' + (l.t[c.u.id] || 0) + ' of ' + all + '\nDraw in ' + Math.ceil((l.ends - Date.now()) / 3600000) + 'h' + (l.last ? '\nLast winner: ' + l.last.name + ' (' + l.last.prize + ')' : '') + '\n\n' + P + 'lottery buy <n>  (' + TICKET + ' Yul each)');
}, 'Daily lottery', 'lottery [buy <n>]');

// ---------- info ----------
reg.add(['gamblegc', 'casino'], 'GAMBLE', async c => {
  await G.ensure(c.sock);
  return c.reply('🎰 *OFFICIAL GAMBLE GROUP*\n' + (G.isOfficial(c.jid) ? '✅ You are in it. Games are open here.' : G.denied()) + '\n\nGames: slots, coinflip, gdice, roulette, wheel, crash, horserace, scratch, blackjack, highlow, poker, lottery (see ' + P + 'menu gambling)');
}, 'Where gambling is allowed', { platforms: ['whatsapp'] });
reg.add(['gcid'], 'GAMBLE', c => (c.isGroup ? c.reply('🆔 This group id:\n' + c.jid + '\n\nTo make it the official gamble group set:\nGAMBLE_GC=' + c.jid) : c.reply('Use this inside a group.')), 'Show this group\'s id (for GAMBLE_GC)', { platforms: ['whatsapp'] });
