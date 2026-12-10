// .guide : how to use the bot, in the Architect / the the Gates style.
const reg = require('../lib/registry');
const P = process.env.PREFIX || '.';

const box = (icon, title, sub) => '╭━━━『 ' + icon + ' *' + title + '* 』━━━╮\n' + (sub ? '┃  ⟡ ' + sub + ' ⟡\n' : '') + '╰━━━━━━━━━━━━━━━━━╯\n';
const sec = (icon, title) => '\n┏━━━━━━━━━━━━━━━━━\n┃ ' + icon + ' ' + title + '\n┗━━━━━━━━━━━━━━━━━\n';
const li = (cmd, text) => '│ ◈ *' + P + cmd + '*' + (text ? '  ' + text : '') + '\n';
const tip = t => '\n💡 ' + t + '\n';
const foot = '\n╰━━━━━━━━━━━━━━━━━\n🌟 Architect\n👥 Official group: ' + P + 'support';

const TOPICS = {
  start() {
    return box('🪲', 'ARCHITECT GUIDE', 'H O W   T O   P L A Y') +
      '\nWelcome, Hunter. Follow these steps and you will be a legend of the the Gates.\n' +
      sec('1️⃣', 'FIRST STEPS') + li('register YourName', 'choose your name') + li('daily', 'free Yul every 24 hours') + li('work', 'earn Yul every hour') + li('profile', 'see your stats') +
      sec('2️⃣', 'GO ADVENTURING') + li('travel via appia', 'leave town for the Via Appia') + li('explore', 'fight, find chests, gain XP (every 15s)') + li('rest', 'heal your hearts at a rest spot') + li('boss', 'challenge the area boss (full hearts needed)') +
      sec('3️⃣', 'GET STRONGER') + li('shop', 'buy blades, hearts, charms, leveling gear') + li('buy nail1', 'buy an item by its id') + li('quests', 'see quests') + li('accept q2', 'start a quest') + li('exp', 'your level and XP boosts') +
      sec('4️⃣', 'HAVE FUN') + li('cards', 'your card collection') + li('menu gambling', 'games of the official gamble group') + li('kill @user', 'anime reactions') + li('website', 'how to sign up on the website') + li('minigame', 'play the hunter arena for XP') + li('duel @user', 'fight a friend online') + li('afk reason', 'tell people you are away') +
      '\n📖 *More guides*\n' + li('guide quest') + li('guide shop') + li('guide fun') + li('guide group') + li('guide media') + li('guide web') +
      tip('Chatting in groups also gives you XP. Just talk and level up!') + foot;
  },
  quest() {
    return box('🗡️', 'THE KNIGHT\'S PATH', 'Q U E S T   G U I D E') +
      sec('🗺️', 'TRAVEL') + li('map', 'all areas and their level needs') + li('travel silva nera', 'go to an area') +
      '│ Areas: Via Appia (Lv 1), Silva Nera (5), Mushroom Marshes (10), City of Ashes (15), Deep Catacombs (22), Insect Nest (30)\n' +
      sec('⚔️', 'FIGHTING') + li('explore', 'every 15 seconds') +
      '│ You may meet: enemies, hidden chests, campfires, lore, or a spike trap.\n' +
      '│ Your hearts (❤️) are your health. Mana fills as you strike and heals you or casts spells automatically.\n' + li('rest', 'refill hearts (every 2 minutes)') + li('boss', 'every 5 minutes, needs full hearts') +
      sec('💀', 'IF YOU DIE') + '│ You wake in Hunter Association Hall and 30% of your Yul goes to your *Wraith*.\n│ Go back to that area and defeat your Wraith to get it back.\n' +
      sec('📜', 'QUESTS') + li('quests', 'your log (max 3 active)') + li('accept q2', 'start one') + li('abandon q2', 'drop one') + '│ Progress counts automatically while you explore. Rewards are paid at once.\n' +
      sec('📿', 'ARTIFACTS') + li('artifacts', 'your artifacts and slots') + li('equip soulcatcher') + li('unequip soulcatcher') + '│ Charms come from first-time boss wins and the shop. You unlock more notches as you level.\n' +
      li('gear', 'your full stats') +
      tip('Stuck on a boss? Buy a better sword and robe in ' + P + 'shop, equip artifacts, then try again.') + foot;
  },
  shop() {
    return box('💰', 'THE MARKET', 'E C O N O M Y   G U I D E') +
      sec('🛒', 'BUYING') + li('shop', 'see the categories') + li('shop leveling', 'open a category') + li('buy <id>', 'buy with Yul') + li('inventory', 'what you own') + li('use lifeblood', 'use a potion') +
      '│ Categories: blades, armor, leveling, charms, potions, extras\n' +
      sec('📈', 'WHAT EACH DOES') + '│ Blades: more damage\n│ Armor: more hearts\n│ Leveling: more XP, Yul, crit and soul\n│ Charms: special bonuses, need notches\n│ Potions: heal, refill mana, or give XP\n' +
      sec('💵', 'EARNING DENARII') + li('daily', 'every 24 hours, grows with your streak') + li('work', 'every hour') + li('mine 1', 'send a miner for 24 hours') + li('collect', 'collect finished mining') + li('slots 100', 'official gamble group only') + li('loan 1000', 'borrow from the System') + li('sellweapon', 'sell weapons') + li('bank', 'safe storage with 1% daily interest') + li('deposit 500') + li('withdraw 500') + li('give @user 500', 'send Yul to a player') + li('transactions', 'your Yul history') +
      tip('Check your boosts any time with ' + P + 'exp and ' + P + 'gear.') + foot;
  },
  love() {
    return box('🎭', 'THE FESTIVAL', 'F U N   G U I D E') +
      sec('⚔️', 'DUELS') + li('duel @user', 'the bot opens a room and sends the link') + li('duel @user 500', 'with a Yul bet') + '│ A real-time 2D fight in your browser: move, jump, blade, dash, Mana Bolt and heal. 7 hearts each.\n│ Keyboard: arrows move, J blade, K dash, L spirit, F heal. On a phone use the buttons.\n' +
      sec('🎭', 'REACTIONS') + li('kill @user') + li('hug @user') + li('kiss @user') + li('slap @user') + li('pat @user') + li('ship @user', 'love meter') +
      sec('💭', 'MIND-READING METERS') + li('gay') + li('goon') + li('simp') + li('sigma') + li('rizz') + li('aura') + li('npc') + '│ ...and more, see ' + P + 'menu. Add @user to check a friend.\n' +
      sec('🪲', 'TALK TO CHARACTERS') + li('char nyx hello', 'chat with a bug companion') +
      foot;
  },
  group() {
    return box('🛡️', 'WATCHERS\' KEEP', 'A D M I N   G U I D E') +
      '\nOnly group admins can use these. Make Architect an admin too so it can act.\n' +
      sec('📢', 'ANNOUNCE') + li('tagall message', 'mention everyone') + li('hidetag message', 'mention everyone silently') + li('infogc', 'group picture and info') +
      sec('👥', 'MEMBERS') + li('kick @user') + li('add 2348012345678') + li('promote @user') + li('demote @user') + li('warn @user', '3 warns = removed') + li('mute @user', 'their messages get deleted') + li('unmute @user') +
      sec('🔒', 'GROUP') + li('close', 'only admins can write') + li('open') + li('link', 'invite link') + li('antilink on', 'delete links from members') + li('welcome on', 'greet new members') + li('setwelcome Hi {user}', 'your own welcome text') + li('out', 'make the bot leave') +
      foot;
  },
  media() {
    return box('🎞️', 'THEATRUM ROMANUM', 'M E D I A   G U I D E') +
      sec('🎵', 'MUSIC AND VIDEO') + li('play Asake Lonely', 'song with its picture') + li('ytmp4 <link>', 'YouTube video') + li('tiktok <link>', 'TikTok video') +
      sec('🖼️', 'PICTURES') + li('waifu') + li('neko') + li('pinterest naruto', 'search pictures') + li('character Levi', 'character art') + li('pfp @user', 'profile picture') +
      sec('✨', 'CONVERT') + li('sticker', 'reply to a photo or short video') + li('toimage', 'reply to a sticker') + li('tomp3', 'reply to a video') + li('vv', 'reply to a view-once photo, video or voice note to open it') + li('speak hello', 'text to voice') +
      foot;
  },
  web() {
    return box('🌐', 'THE WEBSITE', 'S I G N   I N') +
      sec('🔑', 'HOW TO ENTER') + '│ 1. Open the website and tap *Register*\n│ 2. Type your WhatsApp number, a username and a password\n│ 3. The bot sends a 6 digit code to your WhatsApp. Type it on the site.\n│ Next time use *Sign in*. Forgot it? Tap *Forgot password* and the bot sends a new code.\n│ Tip: send "hi" to the bot in a private chat first so it knows your number.\n' +
      sec('✨', 'WHAT YOU CAN DO') + '│ Change your name and profile picture\n│ Buy gear in the shop\n│ Play the System Arena for XP\n│ See your Yul wallet and send Yul\n│ See the global leaderboard\n│ See your stats\n' + li('minigame', 'play the System Arena for XP and Yul') + li('profile', 'shows your website picture in WhatsApp') + li('website', 'get the link again') +
      foot;
  },
};
const ALIAS = { start: 'start', begin: 'start', quest: 'quest', quests: 'quest', rpg: 'quest', game: 'quest', shop: 'shop', economy: 'shop', money: 'shop', geo: 'shop', love: 'love', fun: 'love', anime: 'love', group: 'group', admin: 'group', media: 'media', music: 'media', web: 'web', website: 'web', site: 'web' };

reg.add(['guide', 'howto', 'tutorial', 'start'], 'GENERAL', c => {
  const k = ALIAS[(c.args[0] || 'start').toLowerCase()];
  if (!k) return c.reply('❌ No such guide. Try: ' + Object.keys(TOPICS).slice(1).map(t => P + 'guide ' + t).join(', '));
  return c.sock.sendMessage(c.jid, { text: TOPICS[k]() }, { quoted: c.msg });
});
module.exports = { TOPICS };
