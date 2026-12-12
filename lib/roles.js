'use strict';
const db = require('./db');

const ORDER = ['king', 'queen', 'moderator', 'noble', 'knight', 'citizen', 'peasant', 'exiled'];
const TITLES = {
  king: { title: 'King', icon: '👑', desc: 'The Creator (owner). Ultimate authority over the universe.' },
  queen: { title: 'Queen', icon: '👸', desc: 'Chosen by the King. Weaker than almost every Monarch and Ruler: she outranks only the two weakest seats.' },
  moderator: { title: 'Monarch', icon: '🜲', desc: 'A Monarch or Ruler (moderator). Can revive the fallen.' },
  noble: { title: 'Elite Hunter', icon: '🏰', desc: 'A recognised elite of the Hunter Association.' },
  knight: { title: 'Hunter', icon: '⚔️', desc: 'A licensed hunter.' },
  citizen: { title: 'Citizen', icon: '🏺', desc: 'A full member of the kingdom.' },
  peasant: { title: 'Awakened', icon: '🌾', desc: 'The default rank of a new player.' },
  exiled: { title: 'Exiled', icon: '⛓️', desc: 'Removed from the kingdom; access is suspended.' },
};
const OWNER_NUMBERS = () => String(process.env.OWNER_NUMBER || '').split(',').map(x => x.replace(/\D/g, '')).filter(Boolean);
const OWNER_DISCORD = () => String(process.env.DISCORD_OWNER_IDS || '').split(',').map(x => x.replace(/\D/g, '')).filter(Boolean);
function isOwner(u) {
  if (!u || !u.id) return false;
  const id = String(u.id);
  if (id.startsWith('discord:')) return OWNER_DISCORD().includes(id.replace(/\D/g, ''));
  return OWNER_NUMBERS().includes(id.split('@')[0].replace(/\D/g, ''));
}
const QUEEN_NUMBER = () => String(process.env.QUEEN_NUMBER || '').replace(/\D/g, '');
function isQueen(u) { if (!u || isOwner(u)) return false; return u.queen === true || (!!QUEEN_NUMBER() && String(u.id).split('@')[0] === QUEEN_NUMBER()); }
function setQueen(target, actor) {
  if (target && (isOwner(target) || isExiled(target))) return { ok: false, msg: 'That player cannot be crowned Queen.' };
  Object.values(db.data.users).forEach(u => { if (u.queen) { delete u.queen; record(u, 'queen crown removed', actor); } });
  if (target) { target.queen = true; record(target, 'crowned Queen', actor); }
  db.save(); return { ok: true, msg: target ? target.name + ' is now the Queen.' : 'The throne of the Queen is empty.' };
}
function isModerator(u) { return !!(u && u.mod === true); }
function isExiled(u) { return !!(u && u.exiled === true); }
function keyOf(u) {
  if (isOwner(u)) return 'king';
  if (isExiled(u)) return 'exiled';
  if (isQueen(u)) return 'queen';
  if (isModerator(u)) return 'moderator';
  const k = String((u && u.rankTitle) || 'peasant').toLowerCase();
  return Object.prototype.hasOwnProperty.call(TITLES, k) && !['king', 'queen', 'moderator', 'exiled'].includes(k) ? k : 'peasant';
}
function info(u) { const k = keyOf(u); return Object.assign({ key: k }, TITLES[k]); }
function canModerate(c) { return !!(c && (c.isOwner || isOwner(c.u) || isModerator(c.u) || (isQueen(c.u) && !isExiled(c.u)))); }
function canExile(c, target) {
  if (!canModerate(c) || !target || isOwner(target) || target.id === c.u.id) return false;
  if (!c.isOwner && !isOwner(c.u) && (isQueen(target) || (isModerator(target) && !(isQueen(c.u) && require('./monarchs').queenOutranks(target))))) return false;
  return true;
}
function record(u, action, by, reason) {
  if (!Array.isArray(u.modHistory)) u.modHistory = [];
  u.modHistory.push({ action, by: by && by.id || 'system', reason: String(reason || '').slice(0, 180), at: Date.now() });
  if (u.modHistory.length > 30) u.modHistory.splice(0, u.modHistory.length - 30);
}
function setModerator(target, enabled, actor, squad) {
  if (!target || isOwner(target)) return { ok: false, msg: 'The Creator cannot be changed by this command.' };
  if (isExiled(target)) return { ok: false, msg: 'Pardon this player before changing their staff status.' };
  const MON = require('./monarchs');
  if (enabled) {
    const was = target.mod, r = MON.appoint(target, squad, arguments[4]); if (!r.ok) return r;
    if (!was) target.rankBeforeMod = target.rankTitle || 'peasant';
    target.rankTitle = 'moderator'; target.mod = true;
    record(target, 'seated as ' + r.seat.title, actor);
    db.save(); return { ok: true, msg: r.msg };
  } else {
    if (!target.mod) return { ok: false, msg: 'That player is not a Monarch or Ruler.' };
    const was = MON.dismiss(target);
    target.mod = false; target.rankTitle = target.rankBeforeMod || 'peasant'; delete target.rankBeforeMod;
    record(target, 'removed from the seat' + (was ? ' of ' + was.title : ''), actor);
  }
  db.save(); return { ok: true, msg: target.name + ' is no longer a Monarch or Ruler.' };
}
function setTitle(target, title, actor) {
  const k = String(title || '').toLowerCase();
  if (!['noble', 'knight', 'citizen', 'peasant'].includes(k)) return { ok: false, msg: 'Choose noble, knight, citizen or peasant.' };
  if (!target || isOwner(target) || target.mod || isExiled(target)) return { ok: false, msg: 'That player cannot be assigned this title.' };
  target.rankTitle = k; record(target, 'title set to ' + k, actor); db.save();
  return { ok: true, msg: target.name + ' is now ' + TITLES[k].title + '.' };
}
function exile(target, actor, reason, actorIsOwner) {
  if (!canExile({ u: actor, isOwner: !!actorIsOwner || isOwner(actor) }, target)) return { ok: false, msg: 'You cannot exile that player. Moderators cannot exile the King or another Moderator, and the Queen can only exile the two weakest seats.' };
  if (isExiled(target)) return { ok: false, msg: 'That player is already Exiled.' };
  target.rankBeforeExile = target.mod ? 'moderator' : (target.rankTitle || 'peasant');
  target.exiled = true; target.exiledAt = Date.now(); target.exiledBy = actor.id;
  target.exileReason = String(reason || 'No reason supplied').slice(0, 180);
  record(target, 'exiled', actor, target.exileReason); db.save();
  return { ok: true, msg: target.name + ' has been Exiled. Reason: ' + target.exileReason };
}
function pardon(target, actor, actorIsOwner) {
  if (!canModerate({ u: actor, isOwner: !!actorIsOwner || isOwner(actor) }) || !target || isOwner(target)) return { ok: false, msg: 'You do not have permission to pardon that player.' };
  if (!isExiled(target)) return { ok: false, msg: 'That player is not Exiled.' };
  if (!(actorIsOwner || isOwner(actor)) && target.rankBeforeExile === 'moderator') return { ok: false, msg: 'Only the King may restore an Exiled Moderator.' };
  target.exiled = false; target.rankTitle = target.rankBeforeExile || 'peasant';
  if (target.rankTitle === 'moderator') target.mod = true;
  delete target.rankBeforeExile; delete target.exiledAt; delete target.exiledBy; delete target.exileReason;
  record(target, 'pardoned', actor); db.save();
  return { ok: true, msg: target.name + ' has been pardoned and restored as ' + info(target).title + '.' };
}
function warn(target, actor, reason, actorIsOwner) {
  if (!canModerate({ u: actor, isOwner: !!actorIsOwner || isOwner(actor) }) || !target || isOwner(target) || (!(actorIsOwner || isOwner(actor)) && (isQueen(target) || (isModerator(target) && !(isQueen(actor) && require('./monarchs').queenOutranks(target)))))) return { ok: false, msg: 'You do not have permission to warn that player.' };
  target.warns = (Number(target.warns) || 0) + 1;
  record(target, 'warning #' + target.warns, actor, reason || 'No reason supplied'); db.save();
  return { ok: true, msg: target.name + ' has received warning #' + target.warns + '.' };
}
function hierarchy() { return ORDER.map(k => TITLES[k]); }
module.exports = { ORDER, TITLES, isQueen, setQueen, isOwner, isModerator, isExiled, keyOf, info, canModerate, canExile, setModerator, setTitle, exile, pardon, warn, hierarchy };
