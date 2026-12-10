'use strict';
// Menu, help and text formatting. Sections are written here as *layouts*, but every command shown is checked against the
// live registry (and the platform), so a command that does not exist can never appear. Anything real that no layout mentions
// is gathered into a "More" section automatically.
const reg = require('./registry');
const P = require('./platform');
const D = require('./data');
const R = require('./rpg');
const A = require('./awaken');
const { rom } = require('./util');
const MON = require('./monarchs');
const PW = require('./powers');
// one block per kind: every seat's authority command and its skills, labelled with the seat
const skillCmds = kind => [].concat(...MON.SEATS.filter(s => s.kind === kind).map(s => Array.from(new Set([s.cmd].concat(PW.POWERS.filter(p => p.seat === s.id).map(p => p.slug))))));
const seatLabel = {}; MON.SEATS.forEach(s => { seatLabel[s.cmd] = s.title; });

const PREFIX = process.env.PREFIX || '.';
const VERSION = '27.0.0';
const GROUP_URL = () => require('./webcore').GROUP_URL;
const LINES = ['Fortuna favet audaci.', 'Veni, vidi, vici.', 'Per aspera ad astra.', 'Audentes fortuna iuvat.', 'Hunter Association Hall non uno die aedificata est.'];
const OLD_LINES = ['The light of the the Gates is fading. Press on, Hunter.', 'Rest at a rest spot, then descend again.', 'Every shell has a story. Write yours.', 'Beneath the city, something stirs.', 'Yul is only useful when spent.'];

const SECTIONS = [
  { icon: '🜏', title: 'THE SYSTEM', sub: 'General', key: 'general', cmds: ['menu', 'help', 'guide', 'support', 'afk', 'ping', 'exp', 'rank', 'top', 'alive', 'uptime', 'owner', 'community', 'calc', 'weather', 'speak', 'tts', 'dice', 'flip', 'roll', '8ball', 'joke', 'fact', 'quote'] },
  { icon: '🌑', title: 'HUNTER', sub: 'Hunter profile', key: 'hunter', cmds: ['hunter', 'race', 'class', 'classes', 'skills', 'upgradeskill', 'mana', 'manaf', 'achievements', 'hunterboard', 'train', 'mission'] },
  { icon: '⚔️', title: 'COMBAT', sub: 'Interactive battle', key: 'combat', cmds: ['fight', 'survival', 'pvp', 'pvp4', 'p4', 'accept', 'decline', 'fightstatus', 'punch', 'kick', 'slash', 'parry', 'dodge', 'jump', 'block', 'counter', 'charge', 'domain', 'skill', 'ultimate', 'retreat', 'finish'] },
  { icon: '🌀', title: 'DUNGEON BREAKS', sub: 'Gates, minerals, weapons', key: 'dungeons', cmds: ['dungeons', 'dungeon', 'gates', 'enter', 'raid', 'buydungeon', 'minerals', 'sell', 'forge', 'craft', 'weapons', 'equipweapon', 'sellweapon', 'buyweapon', 'refuseweapon', 'stats', 'statuswindow', 'window', 'allocate'] },
  { icon: '👑', title: 'MONARCH THRONE', sub: 'Monarchs and Rulers', key: 'monarch', ownerOnly: true, cmds: ['monarchs', 'setmonarch', 'setruler', 'grantmonarch', 'removemonarch', 'seats', 'seat', 'setmarshal', 'dismissmarshal', 'marshals', 'possesslog', 'grantxp', 'grantmoney', 'setlevel', 'setrank', 'setrace', 'setclass', 'grantpower', 'heal', 'monitor', 'summonarmy', 'announce', 'control', 'spawndungeon', 'opengate', 'spawnboss', 'worldboss', 'spawn', 'worldevent', 'creator', 'godmode', 'giveall', 'setall', 'grantauthority', 'resetworld', 'shutdown'] },
  { icon: '🏛️', title: 'HUNTER ASSOCIATION', sub: 'Countries & events', key: 'association', cmds: ['association', 'nationalboard', 'greatest', 'setcountry', 'wat', 'awakening', 'awaken', 'extract', 'army'] },
  { icon: '🎶', title: 'MUSIC QUEUE', sub: 'Queue & volume', key: 'music', cmds: ['queue', 'next', 'skip', 'nowplaying', 'clearqueue', 'removequeue', 'shuffle', 'pause', 'resume', 'volume'] },
  { icon: '🜲', title: 'MONARCH SKILLS', sub: 'Monarch skills', key: 'monarchskills', grouped: true, cmds: ['monarchskills'].concat(skillCmds('monarch')) },
  { icon: '🜚', title: 'RULER SKILLS', sub: 'Ruler skills', key: 'rulerskills', grouped: true, cmds: ['rulerskills'].concat(skillCmds('ruler')) },
  { icon: '👁️', title: 'SYSTEM PATH', sub: 'Powers and quests', key: 'powers', cmds: ['powers', 'power', 'dailyquest', 'lore', 'armywar', 'mrlb', 'version'] },
  { icon: '🜲', title: 'ARCHITECT', sub: 'The Architect', key: 'architect', cmds: ['architect', 'system', 'systemstatus', 'edit'] },
  { icon: '🌀', title: 'THE GATES', sub: 'Quests & gates', key: 'quests', cmds: ['quests', 'accept', 'abandon', 'explore', 'boss', 'rest', 'map', 'travel', 'gear', 'artifacts', 'slots', 'equip', 'unequip'] },
  { icon: '🪙', title: 'THE MARKET', sub: 'Economy', key: 'economy', cmds: ['register', 'profile', 'website', 'balance', 'bank', 'deposit', 'withdraw', 'transactions', 'daily', 'work', 'rob', 'mine', 'miners', 'collect', 'shop', 'buy', 'inventory', 'use', 'give', 'pay', 'loan', 'repay', 'debt'] },
  { icon: '🔗', title: 'THE SEAL', sub: 'Website & accounts', key: 'account', cmds: ['2fa', 'code', 'linkaccount', 'unlinkaccount'] },
  { icon: '🏰', title: 'GUILD HALLS', sub: 'Guilds', key: 'guilds', cmds: ['guild', 'guilds', 'createguild', 'joinguild', 'leaveguild', 'guildinfo', 'guildmembers', 'guilddonate', 'guildbank', 'guilddeposit', 'guildwithdraw', 'guildkick', 'guildtop', 'guildwar'] },
  { icon: '🎰', title: 'THE CASINO', sub: 'Gambling', key: 'gambling', cmds: ['gamblegc', 'gcid', 'slots', 'coinflip', 'gdice', 'roulette', 'wheel', 'crash', 'horserace', 'scratch', 'blackjack', 'hit', 'stand', 'double', 'highlow', 'higher', 'lower', 'cashout', 'poker', 'hold', 'lottery'] },
  { icon: '🃏', title: 'CARD VAULT', sub: 'Cards', key: 'cards', cmds: ['cards', 'carddaily', 'cardpack', 'claim', 'cardinfo', 'sellcard', 'givecard', 'cardtop'] },
  { icon: '⚜️', title: 'MONARCH COURT', sub: 'Ranks & moderation', key: 'court', cmds: ['hierarchy', 'throne', 'setqueen', 'removequeen', 'title', 'exile', 'pardon', 'warnplayer', 'warnings', 'broadcast', 'modlist', 'revive', 'fallen'] },
  { icon: '🔮', title: 'THE ORACLE', sub: 'AI', key: 'ai', cmds: ['ai', 'chat', 'ask'] },
  { icon: '🛡️', title: 'GUARD', sub: 'Admin', key: 'admin', cmds: ['tagall', 'everyone', 'registerall', 'hidetag', 'infogc', 'link', 'invite', 'out', 'open', 'close', 'kick', 'promote', 'demote', 'add', 'mute', 'unmute', 'warn', 'antilink', 'welcome', 'setwelcome', 'stopannounce', 'regannounce'] },
  { icon: '🎭', title: 'THEATRE', sub: 'Media', key: 'media', cmds: ['play', 'song', 'ytmp3', 'ytmp4', 'video', 'tiktok', 'sticker', 'toimage', 'tomp3', 'vv', 'image', 'pinterest', 'pfp', 'character'] },
  { icon: '🔥', title: 'FESTIVAL', sub: 'Fun', key: 'fun', cmds: ['kill', 'shoot', 'ship', 'slap', 'hug', 'kiss', 'pat', 'cuddle', 'poke', 'bite', 'bonk', 'yeet', 'highfive', 'handhold', 'tickle', 'feed', 'wave', 'fvck'] },
  { icon: '🏟️', title: 'THE ARENA', sub: 'Games', key: 'games', cmds: ['duel', 'minigame', 'dice', 'flip'] },
  { icon: '💭', title: 'SCALES', sub: 'Meters', key: 'meters', cmds: ['gay', 'les', 'goon', 'simp', 'delulu', 'downbad', 'sigma', 'alpha', 'beta', 'npc', 'baddie', 'cute', 'smart', 'dumb', 'lucky', 'unlucky', 'aura', 'rizz'] },
  { icon: '🐎', title: 'COMPANIONS', sub: 'Characters', key: 'companions', cmds: ['char', 'talk'] },
  { icon: '👑', title: 'CREATOR CHAMBER', sub: 'Owner tools', key: 'owner', ownerOnly: true, cmds: ['addgeo', 'addxp', 'addyul', 'removeyul', 'removexp', 'setlevel', 'saveall', 'github', 'dbstatus', 'backup', 'restore', 'ban', 'unban', 'mod', 'unmod'] },
];
const note = (name, platform) => P.notation(name, platform, PREFIX);

// every section, resolved against the registry for this platform. Names are shown once per section.
function resolve(platform, isOwner) {
  const claimed = new Set(), out = [];
  SECTIONS.forEach(s => {
    if (s.ownerOnly && !isOwner) { s.cmds.forEach(n => claimed.add(n)); return; }
    const list = []; s.cmds.forEach(n => { const e = reg.get(n); if (e && reg.has(n, platform) && list.indexOf(n) === -1) list.push(n); claimed.add(n); });
    // an entry that is only a duplicate shown on Discord (same slash path) is dropped
    const seen = new Set(), uniq = list.filter(n => { const k = platform === 'discord' ? P.slashPath(reg.get(n).main) : n; if (seen.has(k)) return false; seen.add(k); return true; });
    if (uniq.length || s.awaken) out.push(Object.assign({}, s, { list: uniq }));
  });
  const more = [];
  reg.entries().forEach(e => { if (!claimed.has(e.main) && !e.names.some(n => claimed.has(n)) && e.platforms.indexOf(platform) > -1) more.push(e.main); });
  if (more.length) out.push({ icon: '📦', title: 'THE ARMORY', sub: 'Other commands', key: 'more', list: more });
  return out;
}

const SMALL = { a:'ᴀ', b:'ʙ', c:'ᴄ', d:'ᴅ', e:'ᴇ', f:'ғ', g:'ɢ', h:'ʜ', i:'ɪ', j:'ᴊ', k:'ᴋ', l:'ʟ', m:'ᴍ', n:'ɴ', o:'ᴏ', p:'ᴘ', q:'ǫ', r:'ʀ', s:'s', t:'ᴛ', u:'ᴜ', v:'ᴠ', w:'ᴡ', x:'x', y:'ʏ', z:'ᴢ' };
function small(text) { return String(text).toLowerCase().replace(/[a-z]/g, c => SMALL[c] || c); }
function sectionText(s, platform, u) {
  const title = small(s.sub || s.title);
  let t = '╭━━〔 ' + s.icon + ' ' + title + ' 〕━━┈⊷\n';
  t += s.list.map(n => (s.grouped && seatLabel[n] ? '┃ ▸ ' + small(seatLabel[n]) + '\n' : '') + '┃ ✫✧│ ' + note(n, platform)).join('\n');
  return t + '\n╰━━━━━━━━━━━━┈⊷';
}

const bar = (cur, max, n) => { n = n || 8; const f = max > 0 ? Math.max(0, Math.min(n, Math.round(cur / max * n))) : 0; return '▰'.repeat(f) + '▱'.repeat(n - f); };
function header(platform, u, name) {
  let hud = '';
  if (u) {
    const st = R.stats(u), z = D.ZONES[u.rpg.zone], hp = R.curHp(u), soul = Math.min(st.soul, u.rpg.soul || 0), need = u.xpNeeded || 1;
    const HU = require('./hunter'), HS = HU.stats(u), ra = HU.race(u), cl = HU.cls(u), rk = HU.rankOf(u);
    hud = '┃ ✫ 🌑 ʀᴀᴄᴇ: ' + ra.name + '\n┃ ✫ ' + cl.icon + ' ᴄʟᴀss: ' + cl.name + '\n┃ ✫ 🎖️ ʀᴀɴᴋ: ' + (HU.isCreator(u) ? 'Creator' : HU.isMonarch(u) ? 'Monarch' : rk.name) + '\n┃ ✫ 🏅 ʟᴇᴠᴇʟ: ' + u.level + '\n┃ ✫ ❤️ ʜᴘ: ' + HS.maxHp + ' · 🔵 ᴍᴘ: ' + (HU.mon(u) ? '∞' : HS.maxMp) + '\n┃ ✫ ✨ xᴘ: ' + u.xp + '/' + need + ' ' + bar(u.xp, need) + '\n┃ ✫ 🪙 ɢᴏʟᴅ: ' + u.coins + '\n┃ ✫ 🌍 ᴢᴏɴᴇ: ' + (z ? z.n : '-') + '\n';
  }
  const count = reg.entries().filter(e => e.platforms.indexOf(platform) > -1).length;
  const up = Math.floor(process.uptime());
  const uptime = Math.floor(up / 3600) + 'h ' + Math.floor((up % 3600) / 60) + 'm';
  return '╭━━〔 ⚔️ ᴀʀᴄʜɪᴛᴇᴄᴛ sʏsᴛᴇᴍ 〕━━┈⊷\n┃\n┃ ✫ 👋 ʜᴇʟʟᴏ: ' + (name || 'Hunter') + '\n┃ ✫ 👑 ᴏᴡɴᴇʀ: Benjamin\n┃ ✫ ⚡ sᴛᴀᴛᴜs: Online\n┃ ✫ ⏱️ ᴜᴘᴛɪᴍᴇ: ' + uptime + '\n┃ ✫ 🔰 ᴘʀᴇғɪx: ' + (platform === 'discord' ? '/' : PREFIX) + '\n┃ ✫ 📦 ᴠᴇʀsɪᴏɴ: ' + VERSION + '\n┃ ✫ 📚 ᴛᴏᴛᴀʟ ᴄᴏᴍᴍᴀɴᴅs: ' + count + '\n┃ ✫ 🔐 ᴍᴏᴅᴇ: PUBLIC\n' + (process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL ? '┃ ✫ 🌐 ᴡᴇʙsɪᴛᴇ: ' + require('./webcore').baseUrl() + '\n' : '') + (hud ? hud : '') + '╰━━━━━━━━━━━━┈⊷\n\n⚡ Powered by ARCHITECT';
}
function footer(platform) {
  return '╭━━〔 📖 ɢᴜɪᴅᴇ 〕━━┈⊷\n┃ ✫✧│ ' + note('guide', platform) + '\n┃ ✫✧│ ' + note('help', platform) + ' <command>\n╰━━━━━━━━━━━━┈⊷\n\n⚡ Powered by THE ARCHITECT · SOLO LEVELING';
}

// Returns an array of message strings, each within `limit` characters.
function buildMenu(opts) {
  opts = opts || {}; const platform = opts.platform || 'whatsapp', limit = opts.limit || (platform === 'discord' ? 1900 : 3500);
  let secs = resolve(platform, !!opts.isOwner);
  if (opts.section) {
    const q = String(opts.section).toLowerCase().replace(/^[./]/, '');
    const hit = secs.filter(s => s.key === q || s.title.toLowerCase().indexOf(q) > -1 || s.sub.toLowerCase().indexOf(q) > -1 || s.list.indexOf(q) > -1);
    if (!hit.length) return { ok: false, pages: ['❌ No section called *' + q + '*. Sections: ' + secs.map(s => s.key).join(', ') + '.'] };
    secs = hit;
  }
  const parts = [opts.section ? '' : header(platform, opts.u, opts.name)].filter(Boolean).concat(secs.map(s => sectionText(s, platform, opts.u)));
  const pages = []; let cur = '';
  const push = piece => {
    if (piece.length > limit) { // a single oversized section is split on line boundaries
      piece.split('\n').forEach(line => { if ((cur + '\n' + line).length > limit) { pages.push(cur); cur = line; } else cur = cur ? cur + '\n' + line : line; }); return;
    }
    if (cur && (cur + '\n\n' + piece).length > limit) { pages.push(cur); cur = piece; } else cur = cur ? cur + '\n\n' + piece : piece;
  };
  parts.forEach(push);
  const f = footer(platform); if (cur && (cur + '\n\n' + f).length > limit) { pages.push(cur); cur = f; } else cur = cur ? cur + '\n\n' + f : f;
  pages.push(cur);
  return { ok: true, pages: pages.filter(Boolean) };
}
const sections = (platform, isOwner) => resolve(platform, isOwner).map(s => ({ key: s.key, title: s.title, commands: s.list }));

function helpFor(name, platform) {
  const n = String(name || '').replace(/^[./]/, '').toLowerCase(), e = reg.get(n);
  if (!e || (platform && e.platforms.indexOf(platform) === -1)) {
    if (e) return '❌ *' + n + '* only works on ' + e.platforms.join(' and ') + '.';
    return '❌ No command called *' + n + '*. See ' + note('menu', platform || 'whatsapp');
  }
  const alias = e.names.filter(x => x !== e.main && (!platform || P.slashPath(x) !== P.slashPath(e.main)));
  return 'ℹ️ *' + note(e.main, platform || 'whatsapp') + '*\n' + (e.desc ? '📝 ' + e.desc + '\n' : '') + '📂 Category: ' + e.cat + (e.usage ? '\n🔧 Usage: ' + note(e.main, platform || 'whatsapp') + ' ' + e.usage.replace(/^\S+\s?/, '') : '') + (alias.length && platform !== 'discord' ? '\n🔀 Also: ' + alias.map(x => note(x, platform || 'whatsapp')).join(' ') : '') + '\n📱 Works on: ' + e.platforms.join(', ');
}

function spawnText(sp, platform) {
  const c = sp.card;
  return '🃏 *A wild card appeared!*\n' + c.rarityName + ' · *' + c.name + '* (' + c.element + ')\n\nBe the first to claim it:\n*' + (platform === 'discord' ? '/claim code:' : PREFIX + 'claim ') + sp.code + '*\n⏳ Expires in ' + Math.round(sp.expiresInMs / 60000) + ' minutes. One person only.';
}

// ---------- text conversion ----------
// Handlers write WhatsApp-style text with ".command" hints. For Discord: *bold* -> **bold**, _italic_ -> *italic*,
// ".daily" -> "/daily" (using the real slash path), "@123..." -> a real mention.
function rewriteCommands(text, platform) {
  if (platform !== 'discord') return text;
  return text.replace(/(^|[\s(*`'"_])\.([a-z0-9]{2,20})(?![\w.])/g, (m, pre, name) => (reg.has(name, 'discord') ? pre + P.slashPath(reg.get(name).main).replace(/^\//, '/') : m));
}
function toDiscord(text) {
  let t = String(text == null ? '' : text);
  t = rewriteCommands(t, 'discord');
  t = t.replace(/(^|[\s(\[])\*([^*\n]+?)\*(?=[\s).,!?:;\]]|$)/g, '$1**$2**');
  t = t.replace(/(^|[\s(\[])_([^_\n]+?)_(?=[\s).,!?:;\]]|$)/g, '$1*$2*');
  t = t.replace(/@(\d{17,20})\b/g, '<@$1>');
  return t;
}
const format = (text, platform) => platform === 'discord' ? toDiscord(text) : String(text == null ? '' : text);
// splits long text for a platform limit, on line boundaries
function split(text, limit) {
  const out = []; let cur = '';
  String(text).split('\n').forEach(line => {
    while (line.length > limit) { if (cur) { out.push(cur); cur = ''; } out.push(line.slice(0, limit)); line = line.slice(limit); }
    if ((cur + '\n' + line).length > limit && cur) { out.push(cur); cur = line; } else cur = cur ? cur + '\n' + line : line;
  });
  if (cur) out.push(cur); return out;
}

module.exports = { small, bar, SECTIONS, VERSION, buildMenu, sections, helpFor, spawnText, rewriteCommands, toDiscord, format, split, resolve, note };
