'use strict';
// Command registry. Every command registers here; menus, /help and the Discord slash definitions are built from it,
// so nothing can be listed that does not exist.
const P = require('./platform');
const commands = new Map();      // every name (main + aliases) -> entry
const cats = {};                 // CATEGORY -> [main names]

// The dead cannot fight, earn, gamble or train. Only a Monarch or the Creator can revive them (.revive).
const DEAD_BLOCK = new Set(['explore', 'boss', 'rest', 'work', 'mine', 'rob', 'duel', 'duelwh', 'minigame', 'slots', 'gamble', 'coinflip', 'gdice', 'roulette', 'wheel', 'crash', 'horserace', 'scratch', 'blackjack', 'highlow', 'poker', 'lottery', 'train', 'mission', 'fight', 'survival', 'pvp', 'pvp4', 'p4', 'enter', 'travel', 'map']);
const deadMsg = '💀 You are *dead*. Wait 15 minutes, or ask a *Monarch*, a *Ruler* or the *Creator* to use *.revive @you*.';
function add(names, cat, fn, desc, opts) {
  if (!Array.isArray(names)) names = [names];
  opts = opts || {};
  const main = names[0];
  if (DEAD_BLOCK.has(main)) { const inner = fn; fn = c => (c && c.u && require('./realm').isDead(c.u) ? c.reply(deadMsg) : inner(c)); }
  { const inner0 = fn; fn = c => { try { const h = c && c.u && c.u.hunter; if (h && h.lockUntil && h.lockUntil > Date.now() && !require('./realm').staff(c.u)) return c.reply('🧊 You are bound by a Monarch\'s authority for ' + Math.ceil((h.lockUntil - Date.now()) / 1000) + ' more seconds.'); } catch (e) {} return inner0(c); }; }
  const entry = {
    fn, main, cat, names, desc: desc || require('./descs')[main] || '', usage: opts.usage || '', owner: !!opts.owner,
    platforms: opts.platforms || P.defaultPlatforms(cat, main),
  };
  (cats[cat] = cats[cat] || []);
  if (cats[cat].indexOf(main) === -1) cats[cat].push(main);
  names.forEach(n => commands.set(n, entry));
  return entry;
}
function remove(mains) { const set = new Set([].concat(mains)); Array.from(commands.entries()).forEach(([k, e]) => { if (set.has(e.main)) commands.delete(k); }); Object.keys(cats).forEach(c => { cats[c] = cats[c].filter(m => !set.has(m)); if (!cats[c].length) delete cats[c]; }); }
const get = n => commands.get(n);
const mains = () => Array.from(new Set(Array.from(commands.values()))).map(e => e.main);
const entries = () => Array.from(new Set(commands.values()));
const names = platform => Array.from(commands.keys()).filter(n => !platform || commands.get(n).platforms.indexOf(platform) > -1);
const has = (n, platform) => { const e = commands.get(n); return !!e && (!platform || e.platforms.indexOf(platform) > -1); };
module.exports = { remove, add, get, has, cats, commands, mains, entries, names, count: () => entries().length };
