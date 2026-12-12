'use strict';
const reg = require('../lib/registry'), db = require('../lib/db'), ACH = require('../lib/achievements');
reg.add(['achievements', 'ach', 'badges'], 'HUNTER', c => {
  const t = c.target && c.target(); const u = t ? db.getUser(db.resolve(t)) : c.u, rows = ACH.view(u), page = Math.max(1, parseInt(c.args.find(a => /^\d{1,2}$/.test(a))) || 1), per = 12, pages = Math.ceil(rows.length / per);
  return c.reply('🏆 *ACHIEVEMENTS · ' + u.name + '*\n' + ACH.count(u) + '/' + ACH.LIST.length + ' unlocked\n\n' + rows.slice((page - 1) * per, page * per).join('\n') + '\n\nPage ' + page + '/' + pages + (pages > 1 ? ' · .achievements ' + (page % pages + 1) : ''), t ? [t] : []);
}, 'Your achievements and progress', { usage: 'achievements [page] [@player]' });
