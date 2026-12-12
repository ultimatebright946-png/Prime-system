'use strict';
// Selling weapons: to the System (40% of the material value) or to another player.
const db = require('./db'), D = require('./dungeons'), H = require('./hunter'), L = require('./loan');
const value = w => (w.cost ? Math.floor(Object.keys(w.cost).reduce((s, k) => s + w.cost[k] * (k === 'stones' ? D.STONE_PRICE : D.MINERALS[k].price), 0) * 0.4) : 0);
const owned = (u, q) => { const w = D.wfind(q); return w && (H.of(u).weapons || []).some(x => x.id === w.id) ? w : null; };
function take(u, w) { const h = H.of(u); h.weapons = h.weapons.filter(x => x.id !== w.id); if (h.weapon === w.id) { const best = h.weapons.slice().sort((a, b) => b.atk - a.atk)[0]; h.weapon = best ? best.id : null; } }
function give(u, w) { const h = H.of(u); h.weapons = h.weapons || []; h.weapons.push({ id: w.id, name: w.name, rarity: w.rarity, atk: w.atk }); if (!h.weapon) h.weapon = w.id; }
function sell(u, q) {
  const w = owned(u, q); if (!w) return { ok: false, msg: 'You do not own that weapon. See .weapons' };
  if (!w.cost) return { ok: false, msg: 'A System relic cannot be sold.' };
  take(u, w); db.money(u, value(w), 'weaponsale', 'Sold ' + w.name); db.save(); return { ok: true, msg: 'Sold ' + w.name + ' for ' + value(w) + ' Yul.' };
}
const offers = new Map();   // buyer id -> offer
function offer(seller, buyer, q, price) {
  const w = owned(seller, q); if (!w || !w.cost) return { ok: false, msg: 'You do not own a sellable weapon by that name.' };
  if (seller.id === buyer.id) return { ok: false, msg: 'That is you.' };
  price = Math.floor(Number(price)); if (!(price >= 1 && price <= 1e9)) return { ok: false, msg: 'Enter a price.' };
  offers.set(buyer.id, { seller: seller.id, weapon: w.id, price, until: Date.now() + 10 * 60000 });
  return { ok: true, msg: seller.name + ' offers ' + w.name + ' (+' + w.atk + ' atk) to ' + buyer.name + ' for ' + price + ' Yul.\nAccept with .buyweapon or refuse with .refuseweapon (10 minutes).' };
}
function accept(buyer) {
  const o = offers.get(buyer.id); if (!o || o.until < Date.now()) return { ok: false, msg: 'You have no open weapon offer.' };
  const s = db.data.users[o.seller], w = s && owned(s, o.weapon); if (!w) { offers.delete(buyer.id); return { ok: false, msg: 'The seller no longer has that weapon.' }; }
  if (owned(buyer, w.id)) return { ok: false, msg: 'You already own ' + w.name + '.' };
  const why = L.blocked(buyer); if (why) return { ok: false, msg: why };
  if (buyer.coins < o.price) return { ok: false, msg: 'You need ' + o.price + ' Yul.' };
  offers.delete(buyer.id); take(s, w); give(buyer, w); db.money(buyer, -o.price, 'market', 'Bought ' + w.name + ' from ' + s.name); db.money(s, o.price, 'market', 'Sold ' + w.name + ' to ' + buyer.name); db.save();
  return { ok: true, msg: buyer.name + ' bought ' + w.name + ' for ' + o.price + ' Yul.' };
}
const refuse = u => (offers.delete(u.id) ? { ok: true, msg: 'Offer refused.' } : { ok: false, msg: 'No open offer.' });
module.exports = { value, sell, offer, accept, refuse };
