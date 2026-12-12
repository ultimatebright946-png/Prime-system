'use strict';
const reg = require('../lib/registry'), db = require('../lib/db'), M = require('../lib/market'), D = require('../lib/dungeons');
const P = process.env.PREFIX || '.';
const say = (c, r, m) => c.reply((r.ok ? '✅ ' : '❌ ') + r.msg, m);
reg.add(['sellweapon'], 'DUNGEONS', c => {
  const t = c.target && c.target();
  if (!c.full) return c.reply('⚒️ *WEAPON PRICES* (selling to the System)\n' + D.WEAPONS.filter(w => w.cost).map(w => w.name + ' — ' + M.value(w) + ' Yul').join('\n') + '\n\n' + P + 'sellweapon <name>\n' + P + 'sellweapon @player <name> <price>');
  if (!t) return say(c, M.sell(c.u, c.full));
  const a = c.args.filter(x => !/^@/.test(x)), price = a.pop();
  return say(c, M.offer(c.u, db.getUser(db.resolve(t)), a.join(' '), price), [t]);
}, 'Sell a weapon to the System or to a player', { usage: 'sellweapon [@player] <name> [price]' });
reg.add(['buyweapon'], 'DUNGEONS', c => say(c, M.accept(c.u)), 'Accept a weapon offer');
reg.add(['refuseweapon'], 'DUNGEONS', c => say(c, M.refuse(c.u)), 'Refuse a weapon offer');
