'use strict';
const reg = require('../lib/registry'), L = require('../lib/loan');
const P = process.env.PREFIX || '.';
const say = (c, r) => c.reply((r.ok ? '✅ ' : '❌ ') + r.msg);
reg.add(['loan', 'borrow'], 'ECONOMY', c => (c.args[0] ? say(c, L.take(c.u, c.args[0])) : c.reply('🏦 *SYSTEM LOANS*\nYour limit: *' + L.limit(c.u) + '* Yul\nInterest: ' + L.CFG.RATE * 100 + '% · due in ' + L.CFG.HOURS + 'h\nLate: +' + L.CFG.LATE * 100 + '% per day and half your earnings are taken.\n\n' + P + 'loan <amount|max> · ' + P + 'repay <amount|all> · ' + P + 'debt')), 'Borrow Yul from the System', { usage: 'loan <amount|max>' });
reg.add(['repay', 'payloan'], 'ECONOMY', c => say(c, L.repay(c.u, c.args[0])), 'Repay your loan', { usage: 'repay <amount|all>' });
reg.add(['debt', 'myloan'], 'ECONOMY', c => { const l = L.state(c.u); if (!l) return c.reply('✅ You owe nothing. Your loan limit: ' + L.limit(c.u) + ' Yul.'); const left = l.due - Date.now(); return c.reply('🧾 *YOUR DEBT*\nOwed: *' + l.owed + '* Yul (borrowed ' + l.base + ')\n' + (left > 0 ? '⏳ Due in ' + Math.ceil(left / 3600000) + 'h' : '⚠️ OVERDUE by ' + Math.ceil(-left / 3600000) + 'h') + '\n' + P + 'repay all'); }, 'See what you owe');
