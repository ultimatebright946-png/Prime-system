'use strict';
// 16 combat classes. Each has 3 skills + 1 ultimate (unlock levels), a passive, a weakness, evolution steps and stat bias.
// Skills cover EVERY power system of the universe: shadow, fire, ice, lightning, wind, earth, water, poison, holy, dark/necro,
// blood, time, space/gravity, spirit, dragon, beast, blade, archery, martial, void.
// S(id,name,lvl,mp,cd,pow,sys,extra): pow = damage multiplier of a normal attack. extra: status/chance/heal/shield/buff/hits/pierce
const S = (id, name, lvl, mp, cd, pow, sys, x) => Object.assign({ id, name, lvl, mp, cd, pow, sys }, x || {});
const C = (id, name, icon, spec, weak, bias, passive, skills, ultimate, evo) => ({ id, name, icon, spec, weak, bias, passive, skills, ultimate, evo });
const LIST = [
  C('necromancer', 'Shadow Necromancer', '🌑', 'Shadow army and soul magic', 'Fragile body, weak to holy', { int: 4, agi: 2, vit: -1 }, 'Soul Harvest: recover mana on every kill',
    [S('shadowstrike', 'Shadow Strike', 1, 8, 1, 1.4, 'Shadow'), S('shadowextract', 'Shadow Extraction', 25, 20, 3, 1.8, 'Shadow', { heal: 0.08 }), S('graspofdeath', "Death's Grasp", 55, 30, 4, 2.2, 'Necromancy', { status: 'stun', chance: 0.4 })],
    S('monarchdomain', "Monarch's Domain", 100, 60, 7, 4.2, 'Shadow', { status: 'bleed', chance: 0.6, pierce: 0.3 }), ['Shadow Soldier', 'Shadow Commander', 'Shadow Sovereign']),
  C('dancer', 'Heavenly Dancer', '💃', 'Speed, wind and evasion', 'Low defense', { agi: 5, int: 1, def: -2 }, 'Flowing Steps: +10% evasion',
    [S('galedance', 'Gale Dance', 1, 8, 1, 1.3, 'Wind', { hits: 2 }), S('petalstorm', 'Petal Storm', 25, 20, 3, 1.7, 'Wind', { status: 'bleed', chance: 0.5 }), S('heavenstep', 'Heaven Step', 55, 28, 4, 1.2, 'Space', { shield: 0.15, heal: 0.1 })],
    S('thousandwinds', 'Dance of a Thousand Winds', 100, 55, 7, 4.0, 'Wind', { hits: 5 }), ['Wind Dancer', 'Sky Dancer', 'Heaven Dancer']),
  C('pyro', 'Pyrokinetic', '🔥', 'Fire damage and burning', 'Weak to water and ice', { int: 4, str: 1 }, 'Ember Heart: burn chance on every skill',
    [S('fireball', 'Fireball', 1, 8, 1, 1.5, 'Fire', { status: 'burn', chance: 0.4 }), S('flamewall', 'Flame Wall', 25, 20, 3, 1.5, 'Fire', { shield: 0.12, status: 'burn', chance: 0.6 }), S('inferno', 'Inferno', 55, 32, 4, 2.4, 'Fire', { status: 'burn', chance: 0.8 })],
    S('suncrash', 'Sun Crash', 100, 60, 7, 4.3, 'Fire', { status: 'burn', chance: 1 }), ['Flame Mage', 'Fire Lord', 'Flame Sovereign']),
  C('swordsaint', 'Sword Saint', '⚔️', 'Pure blade mastery', 'No ranged skills', { str: 4, agi: 3, def: 1 }, 'Blade Intent: +8% crit chance',
    [S('flashslash', 'Flash Slash', 1, 8, 1, 1.5, 'Blade', { pierce: 0.2 }), S('crescent', 'Crescent Wave', 25, 18, 3, 1.8, 'Blade', { status: 'bleed', chance: 0.5 }), S('dragoncut', 'Dragon Cut', 55, 30, 4, 2.4, 'Blade', { pierce: 0.4 })],
    S('swordheaven', 'Sword of Heaven and Earth', 100, 55, 7, 4.4, 'Blade', { pierce: 0.6 }), ['Blade Adept', 'Sword Master', 'Sword Saint']),
  C('reaper', 'Blood Reaper', '🩸', 'Bleeding and life steal', 'Needs enemy blood to sustain', { str: 3, int: 2, vit: 1 }, 'Blood Pact: heal 6% of damage dealt',
    [S('bloodslash', 'Blood Slash', 1, 8, 1, 1.4, 'Blood', { status: 'bleed', chance: 0.6, leech: 0.2 }), S('crimsonscythe', 'Crimson Scythe', 25, 20, 3, 1.9, 'Blood', { status: 'bleed', chance: 0.7, leech: 0.25 }), S('hemorrhage', 'Hemorrhage', 55, 30, 4, 2.2, 'Blood', { status: 'bleed', chance: 1 })],
    S('crimsonmoon', 'Crimson Moon', 100, 58, 7, 4.2, 'Blood', { status: 'bleed', chance: 1, leech: 0.5 }), ['Blood Hunter', 'Blood Reaper', 'Crimson Lord']),
  C('dragonknight', 'Dragon Knight', '🐲', 'Heavy armour and dragon fire', 'Slow, drains stamina', { str: 3, vit: 3, def: 3, agi: -2 }, 'Dragon Scales: +10% defense',
    [S('lancethrust', 'Dragon Lance', 1, 8, 1, 1.5, 'Dragon', { pierce: 0.25 }), S('scalewall', 'Scale Wall', 25, 18, 3, 1.1, 'Dragon', { shield: 0.25 }), S('dragonbreath', 'Dragon Breath', 55, 32, 4, 2.4, 'Dragon', { status: 'burn', chance: 0.7 })],
    S('skyfall', 'Dragon Sky Fall', 100, 58, 7, 4.3, 'Dragon', { status: 'stun', chance: 0.7 }), ['Drake Knight', 'Wyvern Knight', 'Dragon Lord Knight']),
  C('voidassassin', 'Void Assassin', '🌌', 'Stealth, crits and space', 'Low health', { agi: 5, str: 2, vit: -2 }, 'Void Step: first strike of each fight is a crit',
    [S('voidcut', 'Void Cut', 1, 8, 1, 1.6, 'Void', { pierce: 0.35 }), S('phaseblink', 'Phase Blink', 25, 16, 3, 1.4, 'Space', { shield: 0.1, status: 'stun', chance: 0.3 }), S('deathmark', 'Death Mark', 55, 30, 4, 2.5, 'Void', { pierce: 0.5, status: 'bleed', chance: 0.5 })],
    S('nullcollapse', 'Null Collapse', 100, 58, 7, 4.5, 'Void', { pierce: 0.8 }), ['Void Rogue', 'Void Stalker', 'Void Sovereign']),
  C('archmage', 'Arcane Mage', '🔮', 'Raw spells and lightning', 'Weak to melee burst', { int: 5, agi: 1, def: -2 }, 'Arcane Mind: +20% max mana',
    [S('arcanebolt', 'Arcane Bolt', 1, 6, 1, 1.4, 'Arcane'), S('chainlightning', 'Chain Lightning', 25, 20, 3, 1.8, 'Lightning', { hits: 3, status: 'stun', chance: 0.25 }), S('frostnova', 'Frost Nova', 55, 28, 4, 2.0, 'Ice', { status: 'freeze', chance: 0.5 })],
    S('meteorswarm', 'Meteor Swarm', 100, 60, 7, 4.4, 'Arcane', { status: 'burn', chance: 0.8 }), ['Mage', 'Archmage', 'Arcane Sovereign']),
  C('tamer', 'Beast Tamer', '🐺', 'Beasts and instinct', 'Weak alone, depends on beasts', { str: 2, agi: 3, vit: 1 }, 'Pack Bond: beasts strike alongside you (+10% dmg)',
    [S('fangrush', 'Fang Rush', 1, 8, 1, 1.4, 'Beast', { status: 'bleed', chance: 0.4 }), S('packhunt', 'Pack Hunt', 25, 20, 3, 1.8, 'Beast', { hits: 3 }), S('alphahowl', 'Alpha Howl', 55, 26, 4, 1.4, 'Beast', { status: 'stun', chance: 0.5, heal: 0.1 })],
    S('beastking', 'Call of the Beast King', 100, 56, 7, 4.2, 'Beast', { hits: 4, status: 'bleed', chance: 0.7 }), ['Tamer', 'Beast Master', 'Beast Sovereign']),
  C('paladin', 'Holy Paladin', '✝️', 'Holy damage and healing', 'Weak to dark magic', { vit: 3, def: 3, int: 2 }, 'Blessed Armor: heal 3% max HP every turn',
    [S('holysmite', 'Holy Smite', 1, 8, 1, 1.5, 'Holy'), S('layonhands', 'Lay on Hands', 25, 24, 3, 0.5, 'Holy', { heal: 0.3 }), S('judgement', 'Divine Judgement', 55, 32, 4, 2.3, 'Holy', { status: 'stun', chance: 0.4 })],
    S('heavensgate', "Heaven's Gate", 100, 60, 7, 4.2, 'Holy', { heal: 0.4, pierce: 0.4 }), ['Squire', 'Paladin', 'Divine Paladin']),
  C('demonslayer', 'Demon Slayer', '🗡️', 'Anti-dark and anti-demon', 'Weak to ranged mages', { str: 4, agi: 2, def: 1 }, 'Slayer\'s Eye: +25% damage to Demon, Undead and Vampire',
    [S('wardslash', 'Ward Slash', 1, 8, 1, 1.5, 'Holy', { pierce: 0.2 }), S('sealingchain', 'Sealing Chain', 25, 18, 3, 1.3, 'Spirit', { status: 'stun', chance: 0.6 }), S('purgeflame', 'Purge Flame', 55, 30, 4, 2.3, 'Fire', { status: 'burn', chance: 0.6 })],
    S('exorcism', 'Grand Exorcism', 100, 56, 7, 4.3, 'Holy', { pierce: 0.5, status: 'burn', chance: 0.8 }), ['Slayer', 'Demon Hunter', 'Demon Bane']),
  C('summoner', 'Spirit Summoner', '👻', 'Spirits and elemental allies', 'Spirits fade quickly', { int: 4, vit: 1, agi: 1 }, 'Spirit Link: +15% skill power',
    [S('spiritlance', 'Spirit Lance', 1, 8, 1, 1.5, 'Spirit'), S('tidecall', 'Tide Call', 25, 20, 3, 1.7, 'Water', { heal: 0.1, status: 'freeze', chance: 0.25 }), S('stonegolem', 'Stone Golem', 55, 28, 4, 2.0, 'Earth', { shield: 0.2, status: 'stun', chance: 0.4 })],
    S('spiritparade', 'Parade of Spirits', 100, 58, 7, 4.3, 'Spirit', { hits: 4 }), ['Medium', 'Summoner', 'Spirit King']),
  C('berserker', 'Berserker', '😡', 'Rage and raw force', 'Defense is low, tires quickly', { str: 5, vit: 2, def: -2 }, 'Rage: +damage as HP drops',
    [S('wildswing', 'Wild Swing', 1, 6, 1, 1.5, 'Martial'), S('bonebreaker', 'Bone Breaker', 25, 18, 3, 2.0, 'Martial', { status: 'stun', chance: 0.4 }), S('rampage', 'Rampage', 55, 28, 4, 1.4, 'Martial', { hits: 4 })],
    S('worldsplitter', 'World Splitter', 100, 54, 7, 4.5, 'Martial', { pierce: 0.4 }), ['Brawler', 'Berserker', 'War God']),
  C('chrono', 'Chronomancer', '⏳', 'Time and gravity', 'Draining spells', { int: 5, agi: 2, vit: -1 }, 'Time Sense: +10% dodge chance',
    [S('temporalbolt', 'Temporal Bolt', 1, 8, 1, 1.5, 'Time'), S('gravitywell', 'Gravity Well', 25, 22, 3, 1.6, 'Gravity', { status: 'stun', chance: 0.45 }), S('rewind', 'Rewind', 55, 30, 5, 0.4, 'Time', { heal: 0.35 })],
    S('timestop', 'World Stop', 100, 60, 8, 4.4, 'Time', { status: 'stun', chance: 1, pierce: 0.3 }), ['Time Mage', 'Chronomancer', 'Chrono Sovereign']),
  C('archer', 'Phantom Archer', '🏹', 'Long range and pierce', 'Weak up close', { agi: 5, int: 1, str: 0 }, 'Eagle Eye: +10% crit chance',
    [S('piercingshot', 'Piercing Shot', 1, 6, 1, 1.5, 'Archery', { pierce: 0.4 }), S('rainofarrows', 'Rain of Arrows', 25, 20, 3, 1.4, 'Archery', { hits: 4 }), S('phantomarrow', 'Phantom Arrow', 55, 28, 4, 2.4, 'Archery', { pierce: 0.6, status: 'bleed', chance: 0.5 })],
    S('starfallvolley', 'Starfall Volley', 100, 56, 7, 4.4, 'Archery', { hits: 6, pierce: 0.4 }), ['Scout', 'Phantom Archer', 'Star Archer']),
  C('deathknight', 'Death Knight', '💀', 'Armoured death magic', 'Weak to holy and fire', { str: 3, vit: 3, def: 2, agi: -1 }, 'Undying Will: survive a lethal blow once per fight',
    [S('bonespear', 'Bone Spear', 1, 8, 1, 1.5, 'Necromancy', { pierce: 0.2 }), S('gravechill', 'Grave Chill', 25, 20, 3, 1.6, 'Ice', { status: 'freeze', chance: 0.45 }), S('soulrend', 'Soul Rend', 55, 30, 4, 2.3, 'Necromancy', { leech: 0.3 })],
    S('legionofdead', 'Legion of the Dead', 100, 58, 7, 4.3, 'Necromancy', { hits: 3, status: 'bleed', chance: 0.7 }), ['Skeleton Knight', 'Death Knight', 'Death Sovereign']),
];

// ---- expanded skill sets: three more skills per class (levels 10, 40 and 75) ----
const X = {
  necromancer: [S('soulsiphon', 'Soul Siphon', 10, 12, 2, 1.3, 'Necromancy', { heal: 0.1 }), S('bonecage', 'Bone Cage', 40, 24, 4, 1.6, 'Necromancy', { status: 'stun', chance: 0.5 }), S('legionrise', 'Legion Rise', 75, 40, 5, 2.8, 'Shadow', { hits: 3 })],
  dancer: [S('silkveil', 'Silk Veil', 10, 12, 3, 1.1, 'Wind', { shield: 0.1 }), S('cycloneturn', 'Cyclone Turn', 40, 24, 3, 1.9, 'Wind', { hits: 3 }), S('moonwaltz', 'Moon Waltz', 75, 38, 5, 2.6, 'Space', { heal: 0.12, shield: 0.1 })],
  pyro: [S('emberlash', 'Ember Lash', 10, 12, 2, 1.4, 'Fire', { status: 'burn', chance: 0.5 }), S('magmaburst', 'Magma Burst', 40, 26, 4, 2.1, 'Fire', { status: 'burn', chance: 0.7 }), S('phoenixdive', 'Phoenix Dive', 75, 42, 6, 2.9, 'Fire', { heal: 0.12, status: 'burn', chance: 0.8 })],
  swordsaint: [S('windcut', 'Wind Cut', 10, 10, 2, 1.5, 'Blade', { pierce: 0.1 }), S('ironwill', 'Iron Will Stance', 40, 20, 4, 1.2, 'Blade', { shield: 0.15 }), S('thousandcuts', 'Thousand Cuts', 75, 40, 5, 2.5, 'Blade', { hits: 6 })],
  reaper: [S('scythearc', 'Scythe Arc', 10, 12, 2, 1.5, 'Death', { status: 'bleed', chance: 0.4 }), S('soulreap', 'Soul Reap', 40, 26, 4, 2.0, 'Death', { heal: 0.12 }), S('graveyardtide', 'Graveyard Tide', 75, 42, 6, 3.0, 'Death', { status: 'stun', chance: 0.4 })],
  dragonknight: [S('scalecoat', 'Scale Coat', 10, 12, 3, 1.1, 'Dragon', { shield: 0.14 }), S('dragonclaw', 'Dragon Claw', 40, 24, 3, 2.0, 'Dragon', { status: 'bleed', chance: 0.5 }), S('skybreath', 'Sky Breath', 75, 42, 6, 2.9, 'Dragon', { status: 'burn', chance: 0.6 })],
  voidassassin: [S('shadowstep', 'Shadow Step', 10, 10, 2, 1.4, 'Void', { pierce: 0.2 }), S('nervecut', 'Nerve Cut', 40, 22, 4, 1.7, 'Void', { status: 'stun', chance: 0.5 }), S('voidexecution', 'Void Execution', 75, 40, 6, 3.1, 'Void', { pierce: 0.6 })],
  archmage: [S('arcanebolt', 'Arcane Bolt', 10, 12, 1, 1.5, 'Arcane'), S('manashield', 'Mana Shield', 40, 24, 5, 1.0, 'Arcane', { shield: 0.2 }), S('meteorfall', 'Meteor Fall', 75, 45, 6, 3.0, 'Fire', { status: 'burn', chance: 0.6 })],
  tamer: [S('wildcall', 'Wild Call', 10, 12, 3, 1.3, 'Beast', { hits: 2 }), S('packhowl', 'Pack Howl', 40, 24, 4, 1.7, 'Beast', { shield: 0.1, status: 'bleed', chance: 0.4 }), S('alphastrike', 'Alpha Strike', 75, 40, 5, 2.8, 'Beast', { hits: 3 })],
  paladin: [S('holylight', 'Holy Light', 10, 12, 2, 1.0, 'Holy', { heal: 0.15 }), S('smite', 'Smite', 40, 22, 3, 2.0, 'Holy'), S('divineshield', 'Divine Aegis', 75, 40, 6, 1.5, 'Holy', { shield: 0.3, heal: 0.15 })],
  demonslayer: [S('wardslash', 'Ward Slash', 10, 10, 2, 1.5, 'Blade', { pierce: 0.2 }), S('exorcise', 'Exorcise', 40, 24, 4, 2.0, 'Holy', { status: 'stun', chance: 0.4 }), S('slayersrage', "Slayer's Rage", 75, 40, 5, 2.9, 'Blade', { pierce: 0.5 })],
  summoner: [S('callfamiliar', 'Call Familiar', 10, 12, 3, 1.3, 'Summon', { hits: 2 }), S('spiritlink', 'Spirit Link', 40, 24, 4, 1.4, 'Spirit', { heal: 0.12, shield: 0.1 }), S('gatecall', 'Gate Call', 75, 42, 6, 3.0, 'Summon', { hits: 4 })],
  berserker: [S('bloodrush', 'Blood Rush', 10, 10, 2, 1.6, 'Blood', { leech: 0.15 }), S('rendingroar', 'Rending Roar', 40, 24, 3, 2.1, 'Blood', { status: 'bleed', chance: 0.7 }), S('warcry', 'Undying War Cry', 75, 38, 6, 2.6, 'Blood', { heal: 0.18 })],
  chrono: [S('timeslip', 'Time Slip', 10, 12, 3, 1.1, 'Time', { shield: 0.1 }), S('temporalfreeze', 'Temporal Freeze', 40, 26, 4, 1.6, 'Time', { status: 'freeze', chance: 0.6 }), S('rewind', 'Rewind', 75, 44, 7, 1.5, 'Time', { heal: 0.3 })],
  archer: [S('piercingshot', 'Piercing Shot', 10, 10, 2, 1.6, 'Arrow', { pierce: 0.3 }), S('rainofarrows', 'Rain of Arrows', 40, 24, 4, 2.0, 'Arrow', { hits: 4 }), S('hawkeye', 'Hawk Eye Shot', 75, 40, 6, 3.2, 'Arrow', { pierce: 0.7 })],
  deathknight: [S('graveblade', 'Grave Blade', 10, 12, 2, 1.5, 'Death', { status: 'bleed', chance: 0.4 }), S('unholyaura', 'Unholy Aura', 40, 24, 4, 1.4, 'Death', { shield: 0.15, heal: 0.08 }), S('doomstrike', 'Doom Strike', 75, 42, 6, 3.0, 'Death', { status: 'stun', chance: 0.5 })],
};
LIST.forEach(c => { if (X[c.id]) c.skills = c.skills.concat(X[c.id]).sort((a, b) => a.lvl - b.lvl); });
const BY = {}; LIST.forEach(c => { BY[c.id] = c; BY[c.name.toLowerCase()] = c; });
const get = q => { q = String(q || '').toLowerCase().trim(); return BY[q] || BY[q.replace(/\s+/g, '')] || LIST.find(c => c.name.toLowerCase().indexOf(q) > -1) || null; };
const pick = rng => LIST[Math.floor((rng || Math.random)() * LIST.length)];
const allSkills = () => { const m = {}; LIST.forEach(c => c.skills.concat(c.ultimate).forEach(s => { m[s.id] = Object.assign({ cls: c.id }, s); })); return m; };
module.exports = { LIST, BY, get, pick, allSkills };
