'use strict';
// ARCHITECT SYSTEM RPG: simple JSON-backed progression (xp, levels, ranks, weapons, charms, cards, achievements).
// Kept separate from lib/rpg.js (the main combat engine) so nothing that already depends on that file breaks.
const fs = require('fs');
const path = require('path');

const DIR = path.join(process.env.DATA_DIR || '.', 'database');
const FILE = path.join(DIR, 'arcrpg.json');

function load() {
  fs.mkdirSync(DIR, { recursive: true });
  if (!fs.existsSync(FILE)) fs.writeFileSync(FILE, '{}');
  try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) { return {}; }
}
function save(d) { fs.writeFileSync(FILE, JSON.stringify(d, null, 2)); }

const fresh = () => ({
  xp: 0, level: 1, coins: 0,
  weapons: ['Rusty Dagger'], charms: [], cards: ['Shadow Soldier'],
  achievements: ['👋 Joined The System'],
  wins: 0, kills: 0, losses: 0, dungeons: 0, bosses: 0, daily: 0, gambled: 0, jackpots: 0, quests: 0, streak: 0,
});

// Fills in any field a user saved before it existed, so old records keep working.
function normalize(u) { const f = fresh(); for (const k in f) if (u[k] === undefined) u[k] = f[k]; return u; }

// Works on a database object you already loaded, so changes are never lost to a second load.
function ensure(db, jid) { if (!db[jid]) db[jid] = fresh(); return normalize(db[jid]); }
function getUser(jid) { const db = load(), had = !!db[jid], u = ensure(db, jid); if (!had) save(db); return u; }

const need = level => level * 100;

function addXp(jid, amount) {
  const db = load(), u = ensure(db, jid);
  u.xp += Math.max(0, Math.floor(amount)); let leveled = false;
  while (u.xp >= need(u.level)) { u.xp -= need(u.level); u.level++; leveled = true; }
  const unlocked = checkAchievements(jid, db);
  save(db);
  return { user: u, leveled, unlocked };
}

// Generic counter bump (kills, wins, coins...). Returns newly unlocked achievements.
function bump(jid, field, n) {
  const db = load(), u = ensure(db, jid);
  u[field] = (u[field] || 0) + (n === undefined ? 1 : n);
  const unlocked = checkAchievements(jid, db); save(db); return { user: u, unlocked };
}

function getRank(level) {
  if (level >= 100) return 'SHADOW MONARCH 👑';
  if (level >= 80) return 'MONARCH 🔥';
  if (level >= 60) return 'NATIONAL LEVEL HUNTER ⚡';
  if (level >= 40) return 'S-RANK HUNTER 💎';
  if (level >= 25) return 'A-RANK HUNTER 🟣';
  if (level >= 15) return 'B-RANK HUNTER 🔵';
  if (level >= 8) return 'C-RANK HUNTER 🟢';
  if (level >= 3) return 'D-RANK HUNTER 🟡';
  return 'E-RANK HUNTER ⚪';
}

const WEAPONS = {
  'rusty dagger': { power: 5, emoji: '🗡️', price: 0 },
  'shadow dagger': { power: 25, emoji: '🗡️', price: 500 },
  'monarch blade': { power: 80, emoji: '⚔️', price: 2000 },
  'demon sword': { power: 120, emoji: '🔥', price: 5000 },
  'shadow katana': { power: 200, emoji: '🗡️', price: 10000 },
  'monarch scythe': { power: 500, emoji: '☠️', price: 25000 },
};
const CHARMS = {
  'shadow charm': { boost: '+10% XP', emoji: '🌑', price: 300 },
  'fire charm': { boost: '+20% Power', emoji: '🔥', price: 800 },
  'gold charm': { boost: '+30% Coins', emoji: '💰', price: 1200 },
  'monarch charm': { boost: '+50% All', emoji: '👑', price: 5000 },
};
const CARDS = {
  'shadow soldier': { power: 10, emoji: '🪖', rarity: 'Common' },
  'igris': { power: 100, emoji: '🩸', rarity: 'Epic' },
  'beru': { power: 150, emoji: '🐜', rarity: 'Epic' },
  'tusk': { power: 80, emoji: '🐗', rarity: 'Rare' },
  'jinwoo': { power: 999, emoji: '👑', rarity: 'LEGENDARY' },
  'ashborn': { power: 1000, emoji: '🌑', rarity: 'MYTHIC' },
};

// Every achievement: [name, test(user)]. Adding one here is all it takes; it unlocks automatically.
const ACHIEVEMENTS = [
  // levels
  ['⭐ Level 5 - Awakened', u => u.level >= 5],
  ['⭐ Level 10 - Rising Hunter', u => u.level >= 10],
  ['🌟 Level 20 - Veteran Hunter', u => u.level >= 20],
  ['💎 Level 25 - A-Rank Hunter', u => u.level >= 25],
  ['⚡ Level 40 - S-Rank Hunter', u => u.level >= 40],
  ['🔥 Level 50 - Monarch Candidate', u => u.level >= 50],
  ['🌑 Level 75 - Shadow Sovereign', u => u.level >= 75],
  ['👑 Level 100 - SHADOW MONARCH', u => u.level >= 100],
  // collections
  ['⚔️ Weapon Collector', u => u.weapons.length >= 3],
  ['🗡️ Armory Master', u => u.weapons.length >= 6],
  ['🍀 Charm Master', u => u.charms.length >= 3],
  ['🔮 All Charms Found', u => u.charms.length >= 4],
  ['🃏 Card Collector', u => u.cards.length >= 5],
  ['🎴 Full Deck', u => u.cards.length >= 6],
  ['🩸 Igris Bound', u => u.cards.includes('Igris')],
  ['🐜 Beru Bound', u => u.cards.includes('Beru')],
  ['👑 Jinwoo Awakened', u => u.cards.includes('Jinwoo')],
  ['🌑 Ashborn Claimed', u => u.cards.includes('Ashborn')],
  ['☠️ Monarch Scythe Wielder', u => u.weapons.includes('Monarch Scythe')],
  // combat
  ['☠️ 10 Kills - Slayer', u => u.kills >= 10],
  ['☠️ 50 Kills - Reaper', u => u.kills >= 50],
  ['💀 100 Kills - Death Dealer', u => u.kills >= 100],
  ['🩸 500 Kills - Bloodbath', u => u.kills >= 500],
  ['🥇 First Victory', u => u.wins >= 1],
  ['🏆 10 Wins - Champion', u => u.wins >= 10],
  ['🏅 50 Wins - Undefeated', u => u.wins >= 50],
  ['🏰 Dungeon Crawler', u => u.dungeons >= 5],
  ['🚪 Gate Breaker', u => u.dungeons >= 25],
  ['👹 Boss Slayer', u => u.bosses >= 1],
  ['🐉 Boss Hunter', u => u.bosses >= 10],
  // money
  ['💰 First 1,000 Coins', u => u.coins >= 1000],
  ['💎 Wealthy Hunter (10,000)', u => u.coins >= 10000],
  ['🏦 Tycoon (100,000)', u => u.coins >= 100000],
  ['🎰 Gambler', u => u.gambled >= 10],
  ['🎲 High Roller', u => u.gambled >= 100],
  ['🍀 Jackpot!', u => u.jackpots >= 1],
  // activity
  ['📜 Quest Taker', u => u.quests >= 5],
  ['📚 Quest Master', u => u.quests >= 50],
  ['🎁 Daily Claimer', u => u.daily >= 1],
  ['🔥 7 Day Streak', u => u.streak >= 7],
  ['🌋 30 Day Streak', u => u.streak >= 30],
  ['✨ Fully Equipped', u => u.weapons.length >= 2 && u.charms.length >= 1 && u.cards.length >= 2],
];

// Adds every achievement the user now qualifies for. Returns the list of new ones.
function checkAchievements(jid, db) {
  const u = ensure(db, jid), fresh = [];
  for (const [name, test] of ACHIEVEMENTS) {
    if (!u.achievements.includes(name) && test(u)) { u.achievements.push(name); fresh.push(name); }
  }
  return fresh;
}

// The Creator's fixed profile card shown by .profile
const CREATOR_CARD = {
  name: 'Benjamin', number: '07073333903', rank: 'SHADOW MONARCH', role: 'Creator',
  status: 'Online', joined: '05 Dec 2026', xp: 9999, level: 100,
};

module.exports = { load, save, getUser, addXp, bump, getRank, WEAPONS, CHARMS, CARDS, ACHIEVEMENTS, checkAchievements, CREATOR_CARD, need };
