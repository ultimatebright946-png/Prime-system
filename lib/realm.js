'use strict';
// Core world rules shared by every system: level cap, death and revival, hearts, and staff immunity.
const db = require('./db');
const LEVEL_CAP = Math.max(10, Number(process.env.MAX_LEVEL) || 200);
const REVIVE_MIN = Number(process.env.REVIVE_MINUTES || 15);
const staff = u => !!(u && (u.mod === true || u.owner === true || require('./roles').isOwner(u)));   // the Creator and every Monarch/Ruler
const of = u => require('./hunter').of(u);
const isVessel = u => { const v = u && u.hunter && u.hunter.vessel; if (v && v.until && Date.now() > v.until) { delete u.hunter.vessel; return false; } return !!v; };
function isDead(u) { const h = u && u.hunter; if (!h || !h.dead) return false; if (Date.now() - h.dead.at > REVIVE_MIN * 60000) { h.dead = null; return false; } return true; }
function die(u, where) { if (staff(u)) return false; const h = of(u); h.dead = { at: Date.now(), where: String(where || '').slice(0, 40) }; db.save(); return true; }
const canRevive = actor => !!actor && staff(actor);
function revive(target, actor, force) {
  if (!force && !canRevive(actor)) return { ok: false, msg: 'Only a Monarch, a Ruler or the Creator can revive the fallen. Otherwise wait ' + REVIVE_MIN + ' minutes.' };
  if (!isDead(target)) return { ok: false, msg: target.name + ' is not dead.' };
  target.hunter.dead = null; target.rpg.hp = require('./rpg').stats(target).hp; db.save();
  return { ok: true, msg: '✨ ' + target.name + ' was revived by ' + (force ? 'the system' : actor.name) + ' with full HP.' };
}
const baseHearts = u => 7 + Math.min(33, Math.floor((u.level || 1) / 5));
function bonus(u) { const out = {}; if (staff(u)) { out.dmgPct = 60; out.hp = 10; out.crit = 10; } else if (isVessel(u)) { out.dmgPct = 50; out.crit = 8; } return out; }
function xpMult(u) { let m = 1; if (isVessel(u)) m *= 2; const b = u && u.hunter && u.hunter.bless; if (b && b > Date.now()) m *= 2; const w = db.data.world && db.data.world.xpBoost; if (w && w > Date.now()) m *= 2; return m; }
module.exports = { LEVEL_CAP, REVIVE_MIN, staff, of, isVessel, isDead, die, canRevive, revive, baseHearts, bonus, xpMult };
