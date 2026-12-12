'use strict';
// Web/API adapter for the shared collectible card catalogue in ./deck.
// The WhatsApp card economy remains owned by deck.js so both surfaces share one roster.
const K = require('./deck');
const db = require('./db');
const RARITIES = Object.keys(K.RARITY).map(key => ({ id: key, name: key[0].toUpperCase() + key.slice(1), icon: K.RARITY[key].icon, color: ({ common:'#a8b0bd', uncommon:'#55c98a', rare:'#4d9fff', epic:'#b47aff', legendary:'#f3c65e', mythic:'#ff657f' })[key] }));
const CFG = { PACKS: { standard: { name: 'Hunter Pack', geo: K.PACK.price, gems: 0, cards: K.PACK.size } } };
const cardView = c => Object.assign({}, c, { image: '/cardimg/' + String(c.name).toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.jpg', color: (RARITIES.find(r => r.id === c.rarity) || {}).color || '#a8b0bd' });
function stats(u) {
  const owned = K.owned(u), byRarity = { common:0, uncommon:0, rare:0, epic:0, legendary:0, mythic:0 };
  let total = 0; owned.forEach(x => { total += x.n; byRarity[x.card.rarity] = (byRarity[x.card.rarity] || 0) + x.n; });
  return { unique: owned.length, total, byRarity, best: owned.slice().sort((a,b) => Object.keys(K.RARITY).indexOf(b.card.rarity) - Object.keys(K.RARITY).indexOf(a.card.rarity))[0]?.card || null };
}
function inventory(u) {
  const list = K.owned(u).map(x => Object.assign(cardView(x.card), { iid: x.card.id, qty: x.n, fav: (u.cardFavorites || []).includes(x.card.id), level: 1 }));
  return { cards: list, stats: stats(u), total: list.reduce((n,x) => n + x.qty, 0), unique: list.length, worth: K.worth(u) };
}
function dex(u) { const own = new Set(K.owned(u).map(x => x.card.id)); return K.CARDS.map(c => Object.assign(cardView(c), { owned: own.has(c.id), count: (u.deck || {})[c.id] || 0 })); }
function leaderboard(limit) {
  return Object.entries(db.data.users).map(([uid,u]) => { const s = stats(u); return { uid, pid: uid, name: u.name || 'Hunter', total:s.total, unique:s.unique, score:K.worth(u) }; }).filter(x => x.total).sort((a,b) => b.score-a.score).slice(0,limit || 25).map((x,i) => Object.assign({ rank:i+1 },x));
}
function daily(u) { const r = K.daily(u); return r.ok ? { ok:true, msg:'Daily card claimed: ' + K.label(r.card), card:cardView(r.card), cards:[cardView(r.card)] } : r; }
function buyPack(u, type) { if (type && type !== 'standard') return { ok:false, msg:'Unknown pack type.' }; const r = K.openPack(u); return r.ok ? { ok:true, msg:'Hunter Pack opened.', cards:r.got.map(cardView), card:cardView(r.got[0]) } : r; }
function claim(u, code) { const r = K.claim(u, code, u.id); return r.ok ? Object.assign({},r,{ cards:[] }) : r; }
function favorite(u,id) { const c = K.find(id); if (!c || !(u.deck || {})[c.id]) return {ok:false,msg:'You do not own that card.'}; u.cardFavorites = u.cardFavorites || []; const i=u.cardFavorites.indexOf(c.id); if(i<0)u.cardFavorites.push(c.id);else u.cardFavorites.splice(i,1); db.save(); return {ok:true,msg:(i<0?'Favourited ':'Unfavourited ')+c.name+'.'}; }
function describe(c) { return c ? cardView(c) : null; }
const unavailable = () => ({ ok:false, msg:'This card action is not available in this version.' });
module.exports = { CFG, RARITIES, CARDS:K.CARDS, cardView, describe, stats, inventory, dex, leaderboard, daily, buyPack, openPack:buyPack, claim, favorite, offersFor:() => ({ offers:[], incoming:[], outgoing:[] }), upgrade:unavailable, fusion:unavailable, makeOffer:unavailable, acceptOffer:unavailable, declineOffer:unavailable, _reset:() => {} };
