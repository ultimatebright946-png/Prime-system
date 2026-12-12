'use strict';
// System loans. One at a time, 10% interest, 72 hours to repay. After the due date a 5% late fee is added per day
// (10 days at most) and half of everything you earn goes to the debt. While in debt you cannot send Yul to others.
const db = require('./db');
const HOUR = 3600000, DAY = 24 * HOUR;
const CFG = { RATE: 0.1, HOURS: 72, LATE: 0.05, LATE_DAYS: 10, MAX: 50000, MIN: 100, COOLDOWN: HOUR };
const limit = u => Math.min(CFG.MAX, 1000 + (u.level || 1) * 500);
function state(u) {
  const l = u.loan; if (!l) return null;
  const days = Math.min(CFG.LATE_DAYS, Math.max(0, Math.floor((Date.now() - l.due) / DAY)));
  if (days > (l.late || 0)) { l.owed += Math.ceil(l.base * CFG.LATE * (days - (l.late || 0))); l.late = days; db.save(); }
  return l;
}
const overdue = u => { const l = state(u); return !!l && Date.now() > l.due; };
function take(u, v) {
  if (state(u)) return { ok: false, msg: 'Repay your current loan first (.debt).' };
  const wait = (u.loanAt || 0) + CFG.COOLDOWN - Date.now(); if (wait > 0) return { ok: false, msg: 'The System needs ' + Math.ceil(wait / 60000) + ' more minutes before lending again.' };
  const max = limit(u), n = String(v).toLowerCase() === 'max' ? max : Math.floor(Number(String(v || '').replace(/[,_]/g, '')));
  if (!(n >= CFG.MIN) || n > max) return { ok: false, msg: 'You can borrow ' + CFG.MIN + ' to ' + max + ' Yul at level ' + u.level + '.' };
  const owed = Math.ceil(n * (1 + CFG.RATE));
  u.loan = { base: n, owed, at: Date.now(), due: Date.now() + CFG.HOURS * HOUR, late: 0 };
  db.money(u, n, 'loan', 'Loan from the System'); db.save();
  return { ok: true, msg: 'Borrowed ' + n + ' Yul. Repay ' + owed + ' within ' + CFG.HOURS + ' hours: .repay all' };
}
function repay(u, v) {
  const l = state(u); if (!l) return { ok: false, msg: 'You have no loan.' };
  let n = String(v || '').toLowerCase() === 'all' ? Math.min(l.owed, u.coins) : Math.floor(Number(String(v || '').replace(/[,_]/g, '')));
  if (!(n >= 1)) return { ok: false, msg: 'Use .repay <amount> or .repay all' };
  n = Math.min(n, l.owed); if (n > u.coins) return { ok: false, msg: 'You only have ' + u.coins + ' Yul in your wallet.' };
  db.money(u, -n, 'repay', 'Loan repayment'); const left = settle(u, n); db.save();
  return { ok: true, msg: 'Repaid ' + n + ' Yul. ' + (left ? 'Still owed: ' + left + '.' : 'Your debt is cleared.') };
}
function settle(u, n) { const l = u.loan; l.owed -= n; if (l.owed > 0) return l.owed; delete u.loan; u.loanAt = Date.now(); return 0; }
const blocked = u => (state(u) ? 'Repay your loan first (.debt). You cannot move Yul to others while in debt.' : null);
module.exports = { CFG, limit, state, overdue, take, repay, settle, blocked };
