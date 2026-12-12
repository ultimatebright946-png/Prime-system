'use strict';
// Interactive turn-based combat: PvP duels, hunts against monsters, survival waves. Actions: punch kick slash parry dodge jump block
// counter charge skill ultimate retreat finish. Stats: HP MP stamina crit defense agility strength int evasion, cooldowns, statuses
// (bleed poison burn stun freeze) and healing. State is in memory (a fight expires after 10 minutes of silence).
const crypto = require('crypto');
const H = require('./hunter'), db = require('./db'), Classes = require('./classes'), Races = require('./races');
const TTL = 10 * 60000, fights = new Map(), byUser = new Map(), challenges = new Map();
const ATK = { punch: { sta: 8, pow: 0.9, type: 'mid' }, kick: { sta: 12, pow: 1.1, type: 'ground' }, slash: { sta: 14, pow: 1.35, type: 'ground' } };
const STA = { parry: 10, dodge: 8, jump: 6, block: 5, charge: 10, counter: 12 };
const ACTIONS = ['punch', 'kick', 'slash', 'parry', 'dodge', 'jump', 'block', 'counter', 'charge', 'domain', 'skill', 'ultimate', 'retreat', 'finish'];
const rr = (a, b) => a + Math.random() * (b - a), chance = p => Math.random() < p;
const bar = (c, m, n) => { n = n || 10; const f = Math.max(0, Math.min(n, Math.round(c / Math.max(1, m) * n))); return '█'.repeat(f) + '░'.repeat(n - f); };

function fighterFromUser(u) {
  const s = H.stats(u), h = H.of(u); if (h.god) { s.maxHp *= 1000; s.str *= 5; s.def *= 5; } const sk = H.skillList(u).filter(x => x.unlocked);
  return { kind: 'user', aff: String(h.affinity || '').toLowerCase(), uid: u.id, name: u.name, race: h.race, cls: h.cls, lvl: s.level, hp: s.maxHp, max: s.maxHp, mp: s.maxMp, maxMp: s.maxMp, sta: 100, maxSta: 100, str: s.str, agi: s.agi, int: s.int, def: s.def, eva: s.eva, crit: s.crit, dmgPct: s.dmgPct,
    skills: sk, cd: {}, st: {}, stance: null, charge: false, counterReady: false, shield: 0, shields: 0, first: h.cls === 'voidassassin', undying: h.race === 'undead' || h.cls === 'deathknight', unlimited: H.mon(u) };
}

function monster(level, name, tier) {
  const m = tier || 1, L = Math.max(1, level);
  return { kind: 'npc', name, race: 'monster', cls: 'monster', lvl: L, hp: Math.round((90 + L * 11) * m), max: Math.round((90 + L * 11) * m), mp: 99, maxMp: 99, sta: 100, maxSta: 100, str: Math.round((8 + L * 1.1) * m), agi: Math.round(8 + L * 0.8), int: Math.round((8 + L) * m), def: Math.round((5 + L * 0.7) * m), eva: Math.round(3 + L * 0.2), crit: 6, dmgPct: 0,
    skills: [{ id: 'm1', name: 'Savage Strike', mp: 0, cd: 2, pow: 1.7, sys: 'Beast' }, { id: 'm2', name: 'Venom Bite', mp: 0, cd: 3, pow: 1.3, sys: 'Poison', status: 'poison', chance: 0.6 }, { id: 'm3', name: 'Crushing Roar', mp: 0, cd: 4, pow: 1.5, sys: 'Martial', status: 'stun', chance: 0.3 }], cd: {}, st: {}, stance: null, charge: false, counterReady: false, shield: 0, undying: false };
}
const MON_NAMES = ['Goblin Raider', 'Dire Wolf', 'Stone Golem', 'Ice Bear', 'Giant Spider', 'Orc Brute', 'Ghoul', 'Lizardman', 'Shadow Wraith', 'Magma Drake', 'Armored Knight', 'Venom Naga'];
function newFight(a, b, mode, opts) {
  const f = { id: crypto.randomBytes(3).toString('hex'), mode, p: [a, b], turn: 0, n: 1, log: [], done: false, winner: null, t: Date.now(), wave: 1, rewarded: false, jid: opts && opts.jid };
  fights.set(f.id, f); [a, b].forEach(x => { if (x.uid) byUser.set(x.uid, f.id); }); return f;
}
const fightOf = u => { const id = byUser.get(u.id), f = id && fights.get(id); if (f && !f.done && Date.now() - f.t < TTL) return f; if (id) { byUser.delete(u.id); } return null; };
const say = (f, t) => { f.log.push(t); };
function dmgRoll(att, def, pow, extra) {
  let atk = (att.str * 0.9 + att.int * 0.2) * pow; if (extra && extra.magic) atk = (att.int * 1.1 + att.str * 0.15) * pow;
  atk *= 1 + (att.dmgPct || 0) / 100; if (att.cls === 'berserker') atk *= 1 + (1 - att.hp / att.max) * 0.6;
  if (att.charge) { atk *= 2; att.charge = false; }
  let dd = def.def * (1 - ((extra && extra.pierce) || 0)); let d = atk * (1 - dd / (dd + 90 + def.lvl)) * rr(0.9, 1.1);
  let crit = false; if (att.first || chance(Math.min(0.75, att.crit / 100))) { crit = true; d *= 1.6; att.first = false; }
  if (att.cls === 'demonslayer' && ['demon', 'undead', 'vampire'].indexOf(def.race) > -1) d *= 1.25;
  if (att.race === 'angel' && ['demon', 'undead', 'vampire', 'shadowhuman'].indexOf(def.race) > -1) d *= 1.1;
  return { d: Math.max(1, Math.round(d)), crit };
}
function addStatus(t, name, f, src) { if (t.st.immune) return; if (t.race === 'celestial' && chance(0.5)) return; if (name === 'poison' && (t.race === 'undead' || t.race === 'dwarf') && chance(0.6)) return; if (name === 'bleed' && (t.race === 'undead' || t.race === 'troll') && chance(0.6)) return; t.st[name] = name === 'stun' || name === 'freeze' ? 1 : 3; say(f, '✨ ' + t.name + ' is ' + ({ bleed: 'bleeding 🩸', poison: 'poisoned ☠️', burn: 'burning 🔥', stun: 'stunned 💫', freeze: 'frozen 🧊' }[name]) + '.'); }
// resolve ONE hit: attacker a, defender d, type 'mid' | 'ground' | 'all'
function hit(f, a, d, label, pow, type, extra) {
  extra = extra || {};
  if (d.st.shadow) { say(f, '🌑 ' + d.name + ' phases through ' + label + '.'); return 0; }
  if (d.st.blind) { delete d.st.blind; say(f, '🌫️ Blinded, ' + a.name + ' misses.'); return 0; }
  if (a.st.domain > 0) { pow *= 1.25; type = 'all'; }
  let dmg = dmgRoll(a, d, pow, extra), taken = dmg.d, st = d.stance; d.stance = null; const unavoid = type === 'all';
  if (d.st.domain > 0) taken = Math.round(taken * 0.8);
  if (st === 'dodge' && !d.st.freeze) { const p = Math.max(0.1, Math.min(0.8, (20 + d.eva * 1.5 + (d.agi - a.agi) * 0.8 + (d.cls === 'chrono' ? 10 : 0) + (d.cls === 'dancer' ? 10 : 0)) / 100)) * (unavoid ? 0.5 : 1); if (chance(p)) { say(f, '💨 ' + d.name + ' dodges ' + label + '!'); return 0; } say(f, '💥 ' + d.name + ' fails to dodge.'); }
  if (st === 'jump') { if (type === 'ground') { say(f, '🦘 ' + d.name + ' leaps over ' + label + '!'); return 0; } taken = Math.round(taken * 1.1); say(f, '🦘 The jump does not avoid ' + label + '.'); }
  if (st === 'parry') { const p = Math.max(0.25, Math.min(0.85, (50 + (d.agi + d.int - a.agi - a.int) * 0.6) / 100)); if (chance(p) && !unavoid) { d.counterReady = true; say(f, '🛡️ ' + d.name + ' PARRIES ' + label + '! Counter window open.'); return 0; } say(f, '❌ ' + d.name + "'s parry fails."); }
  if (st === 'block') { taken = Math.round(taken * 0.4); say(f, '🧱 ' + d.name + ' blocks.'); }
  if (d.st.mist) { delete d.st.mist; say(f, '🌫️ ' + d.name + ' fades to mist.'); return 0; }
  if (d.st.armor) taken = Math.round(taken * 0.65); if (d.st.dr) taken = Math.round(taken * 0.7);
  if (d.shield > 0) { const ab = Math.min(d.shield, taken); d.shield -= ab; taken -= ab; if (ab) say(f, '🛡️ Shield absorbs ' + ab + '.'); }
  if (d.st.invuln) { say(f, '🛡️ ' + d.name + ' takes no damage.'); return 0; }
  if (d.st.freeze) taken = Math.round(taken * 1.15);
  d.hp -= taken; say(f, (dmg.crit ? '💥 CRIT! ' : '') + a.name + ' → ' + label + ' hits ' + d.name + ' for ' + taken + '.');
  if (d.hp <= 0 && d.undying) { d.undying = false; d.hp = Math.max(1, Math.round(d.max * 0.15)); say(f, '💀 ' + d.name + ' refuses to die and rises with ' + d.hp + ' HP!'); }
  if (a.race === 'vampire' && taken > 0) a.hp = Math.min(a.max, a.hp + Math.round(taken * 0.08));
  if (extra.leech) a.hp = Math.min(a.max, a.hp + Math.round(taken * extra.leech)); if (a.cls === 'reaper') a.hp = Math.min(a.max, a.hp + Math.round(taken * 0.06));
  if (extra.status && chance(extra.chance || 0.5)) addStatus(d, extra.status, f);
  if (a.race === 'werewolf' && chance(0.2)) addStatus(d, 'bleed', f); if (a.race === 'demon' && chance(0.15)) addStatus(d, 'burn', f); if (a.race === 'darkelf' && chance(0.2)) addStatus(d, 'poison', f);
  return taken;
}
function startTurn(f, x) { // statuses tick, regen
  const ticks = [];
  ['bleed', 'poison', 'burn'].forEach(k => { if (x.st[k] > 0) { const d = Math.max(1, Math.round(x.max * ({ bleed: 0.05, poison: 0.04, burn: 0.06 }[k]))); x.hp -= d; x.st[k]--; ticks.push((k === 'bleed' ? '🩸' : k === 'poison' ? '☠️' : '🔥') + d); if (x.st[k] <= 0) delete x.st[k]; } });
  if (ticks.length) say(f, '⏳ ' + x.name + ' suffers ' + ticks.join(' ') + '.');
  const regen = (x.race === 'troll' ? 0.04 : x.race === 'highorc' || x.race === 'werewolf' ? 0.03 : 0) + (x.cls === 'paladin' ? 0.03 : 0);
  if (regen) x.hp = Math.min(x.max, x.hp + Math.round(x.max * regen));
  x.sta = Math.min(x.maxSta, x.sta + 12); if (!x.unlimited) x.mp = Math.min(x.maxMp, x.mp + 5 + (x.race === 'elf' ? 4 : 0)); else x.mp = x.maxMp;
  ['shadow', 'mist', 'armor', 'dr', 'invuln', 'blind', 'domain'].forEach(k => { if (x.st[k] > 0 && --x.st[k] <= 0) delete x.st[k]; });
  Object.keys(x.cd).forEach(k => { if (x.cd[k] > 0) x.cd[k]--; });
}
const skip = x => { if (x.st.stun > 0) { x.st.stun = 0; delete x.st.stun; return 'stunned 💫'; } if (x.st.freeze > 0) { delete x.st.freeze; return 'frozen 🧊'; } return null; };
function perform(f, ai, action, arg) {
  const me = f.p[ai], foe = f.p[1 - ai], act = action;
  const need = (sta, mp) => { if (me.sta < sta) return 'Not enough stamina (' + Math.floor(me.sta) + '/' + sta + ').'; if (!me.unlimited && me.mp < (mp || 0)) return 'Not enough mana (' + Math.floor(me.mp) + '/' + mp + ').'; return null; };
  if (ATK[act]) { const a = ATK[act], e = need(a.sta); if (e) return { err: e }; me.sta -= a.sta; hit(f, me, foe, act, a.pow, a.type); return {}; }
  if (['parry', 'dodge', 'jump', 'block'].indexOf(act) > -1) { const e = need(STA[act]); if (e) return { err: e }; me.sta -= STA[act]; me.stance = act; say(f, '🛡️ ' + me.name + ' readies ' + act.toUpperCase() + '.'); return {}; }
  if (act === 'charge') { const e = need(STA.charge); if (e) return { err: e }; me.sta -= STA.charge; me.charge = true; me.sta = Math.min(me.maxSta, me.sta + 10); say(f, '⚡ ' + me.name + ' gathers power: the next attack deals double damage.'); return {}; }
  if (act === 'domain') {
    if ((me.cd.domain || 0) > 0) return { err: 'Domain Expansion is recharging (' + me.cd.domain + ' turns).' };
    const e = need(25, 40); if (e) return { err: e }; me.sta -= 25; if (!me.unlimited) me.mp -= 40; me.cd.domain = 6;
    if (foe.st.domain > 0) { delete foe.st.domain; delete me.st.domain; say(f, '🌀 *DOMAIN CLASH!* ' + me.name + ' and ' + foe.name + ' collide their domains. Both barriers shatter!'); return {}; }
    me.st.domain = 3; say(f, '🌀 *DOMAIN EXPANSION!* ' + me.name + ' unfolds a personal domain. Attacks become unavoidable and hit harder; incoming damage is reduced for 2 turns.'); return {};
  }
  if (act === 'counter') { if (!me.counterReady) return { err: 'No opening. You need to PARRY successfully first.' }; const e = need(STA.counter); if (e) return { err: e }; me.sta -= STA.counter; me.counterReady = false; hit(f, me, foe, 'counter', 1.9, 'all'); return {}; }
  if (act === 'finish') { if (foe.hp > foe.max * 0.2) return { err: 'The target must be below 20% HP to FINISH.' }; foe.hp = 0; say(f, '☠️ ' + me.name + ' delivers the FINISHING blow!'); return {}; }
  if (act === 'retreat') { const p = Math.max(0.2, Math.min(0.85, 0.5 + (me.agi - foe.agi) / 100)); if (f.mode === 'pvp' || chance(p)) { if (f.mode === 'pvp' && !chance(p)) { say(f, '🏃 ' + me.name + ' fails to escape!'); return {}; } f.done = true; f.winner = null; f.fled = ai; say(f, '🏃 ' + me.name + ' escapes the battle.'); return {}; } say(f, '🏃 ' + me.name + ' fails to escape!'); return {}; }
  if (act === 'skill' || act === 'ultimate') {
    let sk;
    if (act === 'ultimate') sk = me.skills.find(s => s.lvl >= 100 || s.ult) || me.skills[me.skills.length - 1]; else { const q = String(arg || '').toLowerCase(); sk = /^\d+$/.test(q) ? me.skills[+q - 1] : me.skills.find(s => s.id === q || s.name.toLowerCase() === q) || me.skills.find(s => s.name.toLowerCase().indexOf(q) > -1); }
    if (me.kind === 'user' && act === 'skill' && !sk) return { err: 'Which skill? ' + me.skills.map((s, i) => (i + 1) + '. ' + s.name + ' (' + s.mp + ' MP)').join(', ') };
    if (!sk) return { err: 'No such skill.' }; if (act === 'ultimate' && !(sk.lvl >= 100 || sk.ult)) return { err: 'You have not unlocked your ultimate (level 100).' };
    if ((me.cd[sk.id] || 0) > 0) return { err: sk.name + ' is recharging (' + me.cd[sk.id] + ' turns).' };
    const cost = me.st.starlight ? 0 : sk.mp, e = need(10, cost); if (e) return { err: e }; me.sta -= 10; if (!me.unlimited) me.mp -= cost; me.cd[sk.id] = sk.cd;
    const lvB = 1 + ((me.skillLv && me.skillLv[sk.id] || 1) - 1) * 0.08, sp = (me.cls === 'summoner' ? 1.15 : 1) * lvB * (me.aff && String(sk.sys).toLowerCase() === me.aff ? 1.25 : 1);
    say(f, '✨ ' + me.name + ' uses ' + sk.name + ' [' + sk.sys + ']!');
    if (sk.heal) { const hv = Math.round(me.max * sk.heal * (me.race === 'angel' ? 1.08 : 1)); me.hp = Math.min(me.max, me.hp + hv); say(f, '💚 ' + me.name + ' recovers ' + hv + ' HP.'); }
    if (sk.shield) { me.shield += Math.round(me.max * sk.shield); say(f, '🛡️ ' + me.name + ' gains a ' + Math.round(me.max * sk.shield) + ' shield.'); }
    if (sk.pow >= 0.9 || !(sk.heal || sk.shield)) { const n = sk.hits || 1, per = sk.pow * sp / (n > 1 ? Math.max(1, n * 0.6) : 1); for (let i = 0; i < n && foe.hp > 0; i++) { if (i > 0) foe.stance = null; hit(f, me, foe, sk.name + (n > 1 ? ' #' + (i + 1) : ''), per, act === 'ultimate' ? 'all' : 'mid', { magic: true, status: sk.status, chance: sk.chance, pierce: sk.pierce, leech: sk.leech }); } }
    return {};
  }
  if (act === 'power') {   // Monarch / Ruler signature powers (see lib/powers.js)
    const p = arg || {}; if ((me.cd[p.id] || 0) > 0) return { err: p.name + ' is recharging (' + me.cd[p.id] + ' turns).' };
    const e = need(8, p.mp || 0); if (e) return { err: e }; me.sta -= 8; if (!me.unlimited) me.mp -= (p.mp || 0); me.cd[p.id] = p.cd || 4;
    say(f, '👑 ' + me.name + ' invokes *' + p.name + '*!' + (p.line ? ' ' + p.line : ''));
    if (p.shield) { me.shield += Math.round(me.max * p.shield); say(f, '🛡️ A ' + Math.round(me.max * p.shield) + ' shield surrounds ' + me.name + '.'); }
    if (p.heal) { const hv = Math.round(me.max * p.heal); me.hp = Math.min(me.max, me.hp + hv); say(f, '💚 ' + me.name + ' recovers ' + hv + ' HP.'); }
    if (p.pct) { const cap = f.mode === 'pvp' ? Math.min(p.pct, 0.2) : p.pct, d = Math.max(1, Math.round(foe.max * cap)); foe.hp -= d; say(f, '💥 ' + p.name + ' tears ' + d + ' HP from ' + foe.name + '.'); if (p.drain) { me.hp = Math.min(me.max, me.hp + Math.round(d * p.drain)); } }
    if (p.status && foe.hp > 0) addStatus(foe, p.status, f);
    return {};
  }
  if (act === 'transform') { return { err: 'Transformations are unlocked by race evolution.' }; }
  return { err: 'Unknown action.' };
}
function enemyTurn(f) {
  const me = f.p[1], foe = f.p[0]; startTurn(f, me); if (me.hp <= 0) return; const sk = skip(me); if (sk) { say(f, '⏭️ ' + me.name + ' is ' + sk + ' and loses the turn.'); return; }
  const opts = []; const rdy = me.skills.filter(s => (me.cd[s.id] || 0) <= 0);
  opts.push('punch', 'kick', 'slash'); if (rdy.length) { opts.push('skill', 'skill'); } if (me.sta < 30) opts.push('block', 'dodge'); opts.push('dodge', 'block', 'parry', 'charge'); if (me.counterReady) opts.push('counter', 'counter', 'counter'); if (foe.hp <= foe.max * 0.2) opts.push('finish', 'finish');
  let a = opts[Math.floor(Math.random() * opts.length)], arg = rdy.length ? rdy[Math.floor(Math.random() * rdy.length)].id : ''; let r = perform(f, 1, a, arg); if (r.err) { me.sta = Math.min(me.maxSta, me.sta + 20); perform(f, 1, 'punch'); }
}
function check(f) {
  const [a, b] = f.p;
  if (f.done) return; if (a.hp <= 0 || b.hp <= 0) {
    if (f.mode === 'survival' && b.hp <= 0 && a.hp > 0 && f.maxWave && f.wave >= f.maxWave) { f.done = true; f.winner = 0; f.cleared = true; say(f, '🏆 The dungeon is cleared!'); return; }
    if (f.mode === 'survival' && b.hp <= 0 && a.hp > 0) { f.wave++; const dg = f.dungeon, boss = dg && f.wave === f.maxWave, nx = dg ? monster(dg.lvl + f.wave * 3, boss ? dg.boss : dg.mon[Math.floor(Math.random() * dg.mon.length)], dg.mult * (boss ? 1.9 : 1 + f.wave * 0.08)) : monster(a.lvl + f.wave * 2, MON_NAMES[Math.floor(Math.random() * MON_NAMES.length)], 1 + f.wave * 0.12); nx.hp = nx.max; f.p[1] = nx; f.score = (f.score || 0) + 1; a.hp = Math.min(a.max, a.hp + Math.round(a.max * 0.15)); say(f, '🌊 Wave ' + f.wave + ': ' + nx.name + ' appears!'); return; }
    f.done = true; f.winner = a.hp > 0 ? 0 : 1; say(f, '🏆 ' + f.p[f.winner].name + ' wins!');
  }
}
// main entry: the user performs an action. Returns {ok, text} (and settles rewards when the fight ends)
function act(u, action, arg) {
  const f = fightOf(u); if (!f) return { ok: false, text: 'You are not in a fight. Start one with .fight, .survival or .pvp @player.' };
  const ai = f.p[0].uid === u.id ? 0 : 1; if (f.turn !== ai && f.mode !== 'pve' && f.mode !== 'survival') return { ok: false, text: '⏳ It is not your turn.' };
  f.t = Date.now(); f.log = []; const me = f.p[ai];
  startTurn(f, me); if (me.hp <= 0) { check(f); return finish(f, u); }
  const sk = skip(me); if (sk) { say(f, '⏭️ ' + me.name + ' is ' + sk + ' and loses the turn.'); } else { const r = perform(f, ai, action, arg); if (r.err) { f.log = []; return { ok: false, text: '❌ ' + r.err }; } }
  check(f);
  if (!f.done) { if (f.mode === 'pvp') f.turn = 1 - ai; else { enemyTurn(f); check(f); } f.n++; }
  return finish(f, u);
}
function finish(f, u) {
  let reward = '';
  if (f.done && !f.rewarded) { f.rewarded = true; reward = settle(f); [0, 1].forEach(i => f.p[i].uid && byUser.delete(f.p[i].uid)); }
  return { ok: true, done: f.done, text: render(f) + (reward ? '\n\n' + reward : ''), fight: f };
}
function render(f) {
  const [a, b] = f.p; const line = x => (x.kind === 'user' ? '🧑' : '👹') + ' *' + x.name + '* Lv' + x.lvl + '\n❤️ ' + bar(x.hp, x.max) + ' ' + Math.max(0, x.hp) + '/' + x.max + '  🔵 ' + Math.floor(x.mp >= 9999 ? 9999 : x.mp) + '  ⚡ ' + Math.floor(x.sta) + (Object.keys(x.st).length ? '  ' + Object.keys(x.st).join(',') : '') + (x.counterReady ? '  ↩️counter' : '');
  const turn = f.done ? '' : (f.mode === 'pvp' ? '\n▶️ Turn: *' + f.p[f.turn].name + '*' : '\n▶️ Your move');
  return '⚔️ *' + (f.dungeon ? 'DUNGEON floor ' + f.wave + '/' + f.maxWave : f.mode === 'survival' ? 'SURVIVAL wave ' + f.wave : f.mode === 'pvp' ? 'PVP DUEL' : 'HUNT') + '* · round ' + f.n + '\n' + f.log.join('\n') + '\n\n' + line(a) + '\n' + line(b) + turn + (f.done ? '' : '\n_.punch .kick .slash .parry .dodge .jump .block .counter .charge .domain .skill .ultimate .retreat .finish_');
}
function settle(f) {
  const out = []; const win = f.winner;
  f.p.forEach((x, i) => {
    if (x.kind !== 'user') return; const u = db.data.users[x.uid]; if (!u) return; const h = H.of(u), foe = f.p[1 - i];
    if (f.fled === i) { out.push('🏃 ' + x.name + ' fled.'); return; }
    if (f.dungeon) { const D = require('./dungeons'), dg = f.dungeon;
      if (win === i && f.cleared) { const rw = D.rewards(u, dg.d), R = require('./rpg'); dg.d.claimed[u.id] = 1; const g = R.gainXp(u, rw.xp); if (!H.mon(u)) db.money(u, rw.gold, 'dungeon', dg.name); D.grant(u, rw); h.wins++; h.bosses = (h.bosses || 0) + 1; try { require('./extra').offer(u, dg.name, true); } catch (e) {} out.push('🏆 *' + x.name + '* cleared the *' + dg.name + '*!\n+' + g.gain + ' XP · +' + rw.gold + ' Gold · +' + rw.stones + ' Mana Stones\n⛏️ Minerals: ' + D.mineralText(rw.minerals) + (g.ups ? '\n⬆️ LEVEL UP x' + g.ups : '') + (h.awakened ? '\n🌑 A shadow lingers. Use *.extract*.' : '')); }
      else { h.losses++; const lost = H.mon(u) ? 0 : Math.min(u.coins, Math.round(u.coins * 0.1)); if (lost) db.money(u, -lost, 'dungeon', 'Failed ' + dg.name); const dead = require('./realm').die(u, dg.name); out.push('💔 *' + x.name + '* failed the dungeon' + (lost ? ' and lost ' + lost + ' Gold' : '') + (dead ? '. You are *dead* for ' + require('./realm').REVIVE_MIN + ' minutes (or until a Monarch revives you).' : '.')); }
      return; }
    if (win === i) {
      h.wins++; if (f.mode === 'pvp') h.pvp++; else h.kills += Math.max(1, (f.score || 0) + 1);
      const R = require('./rpg'), xp = Math.round((40 + foe.lvl * 12) * (f.mode === 'survival' ? 1 + f.wave * 0.5 : 1)), gold = Math.round((30 + foe.lvl * 9) * (f.mode === 'survival' ? 1 + f.wave * 0.4 : 1)), st = 1 + Math.floor(foe.lvl / 20) + (f.mode === 'survival' ? f.wave : 0);
      const g = R.gainXp(u, xp); if (!H.mon(u)) db.money(u, gold, 'combat', 'Victory over ' + foe.name); h.cur.stones = (h.cur.stones || 0) + st;
      out.push('🏆 *' + x.name + '*: +' + g.gain + ' XP, +' + gold + ' Gold, +' + st + ' Mana Stones' + (g.ups ? ', LEVEL UP x' + g.ups : '') + (f.mode === 'survival' ? ' (cleared ' + (f.score || 0) + ' waves)' : ''));
    } else { h.losses++; if (!H.mon(u)) { const lost = Math.min(u.coins, Math.round(u.coins * 0.05)); if (lost) db.money(u, -lost, 'combat', 'Defeated by ' + foe.name); out.push('💔 *' + x.name + '* was defeated' + (lost ? ' and lost ' + lost + ' Gold.' : '.')); } else out.push('💔 ' + x.name + ' was defeated.'); }
  });
  db.save(); return out.join('\n');
}
function startHunt(u, mode) {
  if (fightOf(u)) return { ok: false, text: 'You are already in a fight.' };
  const me = fighterFromUser(u), L = u.level || 1, name = MON_NAMES[Math.floor(Math.random() * MON_NAMES.length)];
  const mo = monster(Math.max(1, L + Math.floor(rr(-1, 3))), name, mode === 'survival' ? 1 : 1.0); me.skillLv = H.of(u).skills;
  const f = newFight(me, mo, mode === 'survival' ? 'survival' : 'pve'); f.n = 1; say(f, '🌀 A gate opens. *' + mo.name + '* (Lv' + mo.lvl + ') attacks!'); return { ok: true, text: render(f), fight: f };
}
function startDungeon(u, d) {
  if (fightOf(u)) return { ok: false, text: 'You are already in a fight.' };
  const D = require('./dungeons'), r = D.BY[d.rank.toLowerCase()], me = fighterFromUser(u); me.skillLv = H.of(u).skills;
  const dg = { d, name: r.env + ' (' + r.name + ')', lvl: Math.max(r.req, 1), mult: r.mult, boss: r.boss, mon: r.mon };
  const first = monster(dg.lvl + 3, r.mon[Math.floor(Math.random() * r.mon.length)], r.mult * 1.08);
  const f = newFight(me, first, 'survival'); f.dungeon = dg; f.maxWave = r.floors; f.wave = 1; say(f, '🌀 You step into the *' + dg.name + '*. Floor 1/' + r.floors + ': *' + first.name + '* attacks!'); return { ok: true, text: render(f), fight: f };
}
function challenge(a, b, jid) {
  if (a.id === b.id) return { ok: false, text: 'You cannot duel yourself.' }; if (fightOf(a) || fightOf(b)) return { ok: false, text: 'One of you is already in a fight.' };
  challenges.set(b.id, { from: a.id, t: Date.now(), jid }); return { ok: true, text: '⚔️ *' + a.name + '* challenges *' + b.name + '* to a PvP duel!\n' + b.name + ': *.accept* or *.decline* (2 minutes).' };
}
function accept(b) {
  const c = challenges.get(b.id); if (!c || Date.now() - c.t > 120000) return { ok: false, text: 'No pending challenge.' }; challenges.delete(b.id);
  const a = db.data.users[c.from]; if (!a) return { ok: false, text: 'Challenger not found.' }; if (fightOf(a) || fightOf(b)) return { ok: false, text: 'One of you is already in a fight.' };
  const fa = fighterFromUser(a), fb = fighterFromUser(b); fa.skillLv = H.of(a).skills; fb.skillLv = H.of(b).skills;
  const f = newFight(fa, fb, 'pvp'); f.turn = fa.agi >= fb.agi ? 0 : 1; say(f, '🔔 The duel begins! ' + f.p[f.turn].name + ' is faster and moves first.'); return { ok: true, text: render(f), fight: f, ids: [a.id, b.id] };
}
const decline = b => { const c = challenges.get(b.id); if (!c) return { ok: false, text: 'No pending challenge.' }; challenges.delete(b.id); return { ok: true, text: 'Challenge declined.' }; };
// full AI-vs-AI resolution (guild wars, tournaments)
function auto(ua, ub) {
  const f = newFight(fighterFromUser(ua), ub.kind ? ub : fighterFromUser(ub), 'auto'); let g = 0;
  while (!f.done && g++ < 60) { for (let i = 0; i < 2 && !f.done; i++) { f.turn = i; const me = f.p[i]; startTurn(f, me); if (me.hp <= 0) { check(f); break; } if (skip(me)) continue; const rdy = me.skills.filter(s => (me.cd[s.id] || 0) <= 0 && (me.unlimited || me.mp >= s.mp)); const a = rdy.length && chance(0.5) ? 'skill' : ['punch', 'kick', 'slash'][Math.floor(Math.random() * 3)]; const r = perform(f, i, a, rdy.length ? rdy[Math.floor(Math.random() * rdy.length)].id : ''); if (r.err) { me.sta += 20; perform(f, i, 'punch'); } check(f); } }
  if (!f.done) { f.done = true; f.winner = f.p[0].hp / f.p[0].max >= f.p[1].hp / f.p[1].max ? 0 : 1; }
  [0, 1].forEach(i => f.p[i].uid && byUser.delete(f.p[i].uid)); fights.delete(f.id); return f;
}
module.exports = { perform, startTurn, skip, bar, startDungeon, ACTIONS, act, startHunt, challenge, accept, decline, fightOf, fighterFromUser, monster, auto, render, newFight, fights };
