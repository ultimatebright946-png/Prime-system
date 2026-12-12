'use strict';
const reg = require('../lib/registry'), db = require('../lib/db'), K = require('../lib/deck'), L = require('../lib/loan');
const P = process.env.PREFIX || '.';
const say = (c, r, m) => c.reply((r.ok ? '✅ ' : '❌ ') + r.msg, m);
const other = c => { const t = c.target && c.target(); return t ? { jid: t, u: db.getUser(db.resolve(t)) } : null; };
reg.add(['cards', 'mycards'], 'CARDS', c => {
  const t = other(c), u = t ? t.u : c.u, l = K.owned(u), order = Object.keys(K.RARITY), page = Math.max(1, parseInt(c.args.find(a => /^\d{1,2}$/.test(a))) || 1);
  l.sort((a, b) => order.indexOf(b.card.rarity) - order.indexOf(a.card.rarity));
  const pages = Math.max(1, Math.ceil(l.length / 20));
  return c.reply('🃏 *' + u.name + '\'s cards* (' + l.length + '/' + K.CARDS.length + ')\nValue: ' + K.worth(u) + ' Yul\n\n' + (l.length ? l.slice((page - 1) * 20, page * 20).map(x => K.label(x.card) + (x.n > 1 ? ' x' + x.n : '')).join('\n') + '\n\nPage ' + page + '/' + pages : 'No cards yet. Try ' + P + 'carddaily or ' + P + 'cardpack'));
}, 'Your card collection', { usage: 'cards [page] [@player]' });
reg.add(['cardpack', 'buypack'], 'CARDS', c => { const r = K.openPack(c.u); return c.reply(r.ok ? '📦 *PACK OPENED*\n' + r.got.map(K.label).join('\n') : '❌ ' + r.msg); }, 'Buy a pack of ' + K.PACK.size + ' cards (' + K.PACK.price + ' Yul)');
reg.add(['carddaily', 'freecard'], 'CARDS', c => { const r = K.daily(c.u); if (r.ok && c.sock && c.platform === 'whatsapp') return K.sendCard(c.sock, c.jid, r.card, '🎁 Free card: ' + K.label(r.card) + ' · ' + r.card.rarity, [], c.msg); return c.reply(r.ok ? '🎁 Free card: ' + K.label(r.card) : '⏳ ' + r.msg); }, 'One free card a day');
reg.add(['claim'], 'CARDS', c => say(c, K.claim(c.u, c.args[0], c.jid)), 'Claim a wild card', { usage: 'claim <code>' });
reg.add(['cardinfo', 'card'], 'CARDS', c => { const k = K.find(c.full); if (!k) return c.reply('Use: ' + P + 'cardinfo <id or name>'); const txt = '🃏 *' + K.label(k) + '*\n' + k.description + '\n\n⚔️ Attack: ' + k.attack + '\n🛡️ Defence: ' + k.defense + '\n🔮 Mana: ' + k.mana + '\n\n✨ *' + k.ability + '*\n' + k.abilityText + '\n\n♾️ *Passive:* ' + k.passive + '\n\n🎭 Role: ' + k.role + '\n🎴 Type: ' + k.kind + '\n⭐ Rarity: ' + k.rarity + '\n💰 Sell value: ' + K.RARITY[k.rarity].value + ' Yul\n📦 You own: ' + ((c.u.deck || {})[k.id] || 0) + '\n\n🔗 *Collection bonus:* ' + k.setBonus; return c.sock && c.platform === 'whatsapp' ? K.sendCard(c.sock, c.jid, k, txt, [], c.msg) : c.reply(txt); }, 'Details of a card', { usage: 'cardinfo <id|name>' });
reg.add(['sellcard'], 'CARDS', c => { const a = c.args.slice(), n = a.length > 1 && /^(\d+|all)$/i.test(a[a.length - 1]) ? a.pop().toLowerCase() : 1; return say(c, K.sell(c.u, a.join(' '), n)); }, 'Sell cards for Yul', { usage: 'sellcard <id|name> [amount|all]' });
reg.add(['givecard'], 'CARDS', c => { const t = other(c); if (!t) return c.reply('Use: ' + P + 'givecard @player <card id>'); const why = L.blocked(c.u); if (why) return c.reply('❌ ' + why); return say(c, K.transfer(c.u, t.u, c.args.filter(a => !/^@/.test(a)).join(' ')), [t.jid]); }, 'Give a card to a player', { usage: 'givecard @player <id>' });
reg.add(['cardtop'], 'CARDS', c => { const l = Object.values(db.data.users).filter(u => u.deck && !require('../lib/realm').staff(u)).map(u => ({ u, v: K.worth(u) })).filter(x => x.v).sort((a, b) => b.v - a.v).slice(0, 10); return c.reply('🏆 *TOP COLLECTORS*\n' + (l.length ? l.map((x, i) => (i + 1) + '. ' + x.u.name + ' · ' + x.v + ' Yul').join('\n') : 'Nobody has cards yet.')); }, 'Top card collectors');
