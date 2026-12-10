'use strict';
// Playing cards used by blackjack, high-low and poker.
const crypto = require('crypto');
const SUITS = ['♠', '♥', '♦', '♣'], NAMES = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const rand = n => crypto.randomInt(n);
function deck() { const d = []; for (let s = 0; s < 4; s++) for (let r = 0; r < 13; r++) d.push({ r: r + 2, s }); for (let i = d.length - 1; i > 0; i--) { const j = rand(i + 1); [d[i], d[j]] = [d[j], d[i]]; } return d; }
const show = c => '[' + NAMES[c.r - 2] + SUITS[c.s] + ']';
const hand = h => h.map(show).join(' ');
function total(h) { let t = 0, a = 0; h.forEach(c => { if (c.r === 14) { a++; t += 11; } else t += Math.min(10, c.r); }); while (t > 21 && a) { t -= 10; a--; } return t; }
// five card hand -> [name, payout including the stake]
function poker(h) {
  const r = h.map(c => c.r).sort((a, b) => a - b), cnt = {}; r.forEach(x => { cnt[x] = (cnt[x] || 0) + 1; });
  const g = Object.values(cnt).sort((a, b) => b - a), flush = h.every(c => c.s === h[0].s);
  const wheel = r.join() === '2,3,4,5,14', straight = g.length === 5 && (r[4] - r[0] === 4 || wheel);
  if (straight && flush) return r[0] === 10 ? ['Royal Flush', 250] : ['Straight Flush', 50];
  if (g[0] === 4) return ['Four of a Kind', 25];
  if (g[0] === 3 && g[1] === 2) return ['Full House', 9];
  if (flush) return ['Flush', 6];
  if (straight) return ['Straight', 4];
  if (g[0] === 3) return ['Three of a Kind', 3];
  if (g[0] === 2 && g[1] === 2) return ['Two Pair', 2];
  if (Object.keys(cnt).some(k => cnt[k] === 2 && +k >= 11)) return ['Jacks or Better', 1];
  return ['Nothing', 0];
}
module.exports = { deck, show, hand, total, poker, rand };
