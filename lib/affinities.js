'use strict';
// 24 elemental affinities. Each grants two signature skills (level 1 and level 60) and +25% damage with skills of its own element.
const A = {
  Shadow: ['Shadow Lance', 'Umbral Tide', 'bleed'], Fire: ['Flame Burst', 'Inferno Wave', 'burn'], Ice: ['Frost Shard', 'Glacial Prison', 'freeze'], Lightning: ['Thunder Strike', 'Storm Judgement', 'stun'],
  Wind: ['Gale Slash', 'Tempest Cutter', 'bleed'], Earth: ['Stone Spike', 'Quake Crush', 'stun'], Water: ['Tidal Lash', 'Drowning Surge', 'freeze'], Poison: ['Venom Dart', 'Plague Cloud', 'poison'],
  Holy: ['Radiant Ray', 'Sanctified Wrath', null], Dark: ['Dark Pulse', 'Abyssal Maw', 'bleed'], Blood: ['Blood Spear', 'Crimson Feast', 'bleed'], Time: ['Slow Field', 'Time Fracture', 'freeze'],
  Gravity: ['Crush Field', 'Singularity', 'stun'], Spirit: ['Spirit Bolt', 'Ancestral Wail', null], Void: ['Void Rift', 'Null Collapse', 'stun'], Light: ['Light Lance', 'Dawn Burst', 'burn'],
  Metal: ['Steel Needle', 'Iron Rain', 'bleed'], Plant: ['Thorn Whip', 'Verdant Snare', 'poison'], Sound: ['Sonic Boom', 'Resonant Scream', 'stun'], Sand: ['Sand Blast', 'Dune Burial', 'stun'],
  Magma: ['Lava Spit', 'Eruption', 'burn'], Crystal: ['Crystal Shard', 'Prism Barrage', 'bleed'], Chaos: ['Chaos Bolt', 'Entropy Wave', 'burn'], Dream: ['Nightmare Touch', 'Lucid Collapse', 'stun'],
};
const NAMES = Object.keys(A);
const skillsFor = name => { const a = A[name]; if (!a) return []; const k = name.toLowerCase(); const st = a[2] ? { status: a[2], chance: 0.35 } : { heal: 0.08 };
  return [{ id: 'aff_' + k, name: a[0], lvl: 1, mp: 10, cd: 1, pow: 1.5, sys: name, aff: true }, Object.assign({ id: 'aff2_' + k, name: a[1], lvl: 60, mp: 34, cd: 4, pow: 2.6, sys: name, aff: true }, st)]; };
module.exports = { A, NAMES, skillsFor };
