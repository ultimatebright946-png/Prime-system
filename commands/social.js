const reg = require('../lib/registry');
const db = require('../lib/db');
const M = require('../lib/media');
const D = require('../lib/data');
const { pick, rnd, num, bar } = require('../lib/util');
const PREFIX = process.env.PREFIX || '.';

// ---------- companion chars (Architect, Nyx, ...) ----------
reg.add(['char', 'talk'], 'SOCIAL', async c => {
  const AI = require('../lib/ai'); const k = c.args[0] && D.CHARS.indexOf(c.args[0].toLowerCase()) > -1 ? c.args.shift().toLowerCase() : c.u.activeChar;
  const msg = c.args.join(' '); if (!msg) return c.reply('Use: ' + PREFIX + 'char nyx hello  (names: ' + D.CHARS.join(', ') + ')');
  const a = await AI.ask(msg, D.CINFO[k].n); c.u.activeChar = k; db.save();
  return c.reply(D.CINFO[k].e + ' *' + D.CINFO[k].n + '*: ' + (a || '...'));
});

// ---------- reaction images/gifs ----------
const KILLS = ['killed', 'erased', 'sent to the shadow realm', 'obliterated', 'defeated'];
reg.add(['kill', 'murder'], 'SOCIAL', async c => {
  const t = c.target(); const nm = t ? '@' + num(t) : 'the air';
  const cap = '💀 *' + c.u.name + '* ' + pick(KILLS) + ' ' + nm + '!';
  const who = pick(M.KILL_CHARS);
  return M.image(c.sock, c.jid, [() => M.charImage(who), () => M.waifu('kill')], cap + '\n🔪 ' + who, t ? [t] : [], c.msg);
});
// Every reaction now shows an image (themed character art, cached), like .kill does.
const ACT = {
  hug: ['hugged', '🤗', ['Mitsuri Kanroji', 'Tohru', 'Frieren', 'Yor Forger', 'Mirajane Strauss', 'Tsunade']],
  kiss: ['kissed', '😘', ['Chizuru Mizuhara', 'Yor Forger', 'Loid Forger', 'Nami', 'Boa Hancock', 'Misato Katsuragi']],
  slap: ['slapped', '👋', ['Tsunade', 'Erza Scarlet', 'Esdeath', 'Olivier Armstrong', 'Aqua', 'Sakura Haruno']],
  pat: ['patted', '🥰', ['Frieren', 'Tohru', 'Mirajane Strauss', 'Kurenai Yuhi', 'Yor Forger']],
  cuddle: ['cuddled', '💞', ['Tohru', 'Mitsuri Kanroji', 'Frieren', 'Mirajane Strauss']],
  bite: ['bit', '😈', ['Alucard', 'Revy', 'Mikasa Ackerman', 'Esdeath']],
  poke: ['poked', '👉', ['Monkey D. Luffy', 'Nami', 'Naruto Uzumaki', 'Frieren']],
  wave: ['waved at', '👋', ['Frieren', 'Mitsuri Kanroji', 'Nami', 'Monkey D. Luffy']],
  shoot: ['shot', '🔫', ['Revy', 'Spike Spiegel', 'Riza Hawkeye', 'Alucard']],
  bonk: ['bonked', '🔨', ['Aqua', 'Darkness', 'Erza Scarlet', 'Tsunade']],
  yeet: ['yeeted', '🚀', ['Saitama', 'Monkey D. Luffy', 'Goku', 'Sung Jinwoo']],
  highfive: ['high-fived', '🙌', ['Monkey D. Luffy', 'Naruto Uzumaki', 'Goku', 'Tanjiro Kamado']],
  handhold: ['held hands with', '🤝', ['Yor Forger', 'Loid Forger', 'Chizuru Mizuhara', 'Tohru']],
  tickle: ['tickled', '🤭', ['Mirajane Strauss', 'Nami', 'Frieren', 'Monkey D. Luffy']],
  feed: ['fed', '🍙', ['Monkey D. Luffy', 'Tohru', 'Mitsuri Kanroji', 'Goku']],
};
Object.keys(ACT).forEach(k => {
  reg.add(k, 'SOCIAL', async c => {
    const t = c.target(); const who = pick(ACT[k][2]);
    const cap = ACT[k][1] + ' *' + c.u.name + '* ' + ACT[k][0] + ' ' + (t ? '@' + num(t) : 'everyone') + '!\n✨ ' + who;
    const img = await M.charImage(who);
    if (img) return M.image(c.sock, c.jid, [img], cap, t ? [t] : [], c.msg);
    const url = await M.actionGif(k);                      // backup: animated gif
    if (url && await M.animation(c.sock, c.jid, url, cap, t ? [t] : [], c.msg)) return;
    return M.image(c.sock, c.jid, [() => M.waifu('waifu')], cap, t ? [t] : [], c.msg);
  });
});
reg.add(['fvck', 'fvk', 'fuck'], 'SOCIAL', async c => {
  const t = c.target(); if (!t) return c.reply('Use: ' + PREFIX + 'fvck @user');
  const who = pick(['Esdeath', 'Boa Hancock', 'Makima', 'Yor Forger', 'Revy', 'Mirajane Strauss']);
  const cap = '😏 *@' + num(c.sender) + '* fvcks *@' + num(t) + '*!\n✨ ' + who;
  const img = await M.charImage(who);
  return M.image(c.sock, c.jid, img ? [img] : [() => M.waifu('waifu')], cap, [c.sender, t], c.msg);
}, 'Say "@user fvcks @user" with a picture', { usage: 'fvck @user' });
reg.add(['ship', 'love'], 'SOCIAL', c => {
  const t = c.target(); if (!t) return c.reply('Use: ' + PREFIX + 'ship @user');
  const p = rnd(101); return c.reply('💘 *@' + num(c.sender) + '* + *@' + num(t) + '*\n' + bar(p, 10) + ' ' + p + '%', [c.sender, t]);
});

reg.add(['gender', 'setgender', 'iam'], 'SOCIAL', c => {
  const a = (c.args[0] || '').toLowerCase();
  const g = /^(m|male|man|boy|guy)$/.test(a) ? 'male' : /^(f|female|woman|girl|lady)$/.test(a) ? 'female' : null;
  if (!g) return c.reply('Your gender: *' + (c.u.genderSet ? c.u.gender : 'not set') + '*\nSet it with *' + PREFIX + 'gender male* or *' + PREFIX + 'gender female*.');
  const first = !c.u.genderSet; c.u.gender = g; c.u.genderSet = true; require('../lib/db').save();
  return c.reply('✅ Gender set to *' + g + '*.');
});
