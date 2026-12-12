'use strict';
// The Architect's conversation engine.
// Ported from the Ariel conversation design: stored message -> gate -> wait for quiet -> ONE model call -> parse -> send.
//   - replies when addressed (every DM; in groups a tag, a quote of the bot, or the name "architect"),
//   - back-and-forth: for a short while after answering someone, their next plain message counts as talking to the bot,
//   - joins in unprompted about once per N messages (INVOLVEMENT), only when it has something worth saying,
//   - may answer, react with an emoji, or stay silent,
//   - never repeats its own wording and breaks out of loops,
//   - waits for people to stop typing (batches a burst of messages into one answer).
// Without an AI key the rule-based Architect (lib/architect.js) answers addressed messages instead.
const AI = require('./ai');

const env = (k, d) => (process.env[k] !== undefined && process.env[k] !== '' ? Number(process.env[k]) : d);
const CFG = () => ({
  dmMs: env('ARCH_DM_WAIT_MS', 1400), groupMs: env('ARCH_GROUP_WAIT_MS', 2800), capMs: env('ARCH_CAP_MS', 8000),
  ratePerMin: env('ARCH_RATE_PER_MIN', 6), followUpMs: env('ARCH_FOLLOWUP_MS', 90000), maxFollowUps: env('ARCH_MAX_FOLLOWUPS', 4),
  involvement: env('ARCH_INVOLVEMENT', 14), staleMs: 120000, keep: 30, maxBubbles: 3, maxChars: 420, repeatWindow: 6,
});
const NAME_RE = /\b(architect|the system)\b/i;
const FORMAT = [
  'Reply format (strict):',
  '- To stay silent output exactly: SILENT',
  '- To react with an emoji only output exactly: REACT <one emoji>',
  '- Otherwise write 1 to 3 short chat bubbles separated by a line containing only ---',
  'Never write names with "Name:" prefixes, never use hashtags, at most one emoji per bubble.',
].join('\n');

const norm = t => String(t || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
function repeats(bubbles, own, n) { const mine = own.slice(-n).map(norm).filter(Boolean); return bubbles.some(b => { const x = norm(b); return x.length > 6 && mine.some(m => m === x || (x.length > 14 && (m.indexOf(x) > -1 || x.indexOf(m) > -1))); }); }
function inLoop(bubbles, own) { const f = b => norm(b).split(' ').slice(0, 3).join(' '); const last = own.slice(-3).map(f); return bubbles.length > 0 && last.length === 3 && last.every(x => x && x === f(bubbles[0])); }
function stripTags(t) { return String(t || '').replace(/@\d{6,}/g, '').replace(/^\s*(architect|the architect|bot)\s*:\s*/i, '').trim(); }
function parse(raw, c) {
  const t = String(raw || '').trim();
  if (!t || /^SILENT\b/i.test(t)) return { action: 'silent', bubbles: [] };
  const rx = /^REACT\s+(\S+)/i.exec(t); if (rx) return { action: 'react', bubbles: [rx[1]] };
  const bubbles = t.split(/\n\s*---+\s*\n/).map(stripTags).filter(Boolean).slice(0, c.maxBubbles).map(b => b.slice(0, c.maxChars));
  return bubbles.length ? { action: 'reply', bubbles } : { action: 'silent', bubbles: [] };
}

function create({ send, info, isOn = () => true, locked = () => false, fallback = null, log = console.log, now = Date.now, rand = Math.random }) {
  const chats = new Map(), rate = new Map();
  const counters = { considered: 0, replies: 0, reacts: 0, silent: 0, errors: 0, stale: 0, limited: 0, followUps: 0, joinChecks: 0, joinReplies: 0, repeatDropped: 0, loopBroken: 0 };
  const status = { lastError: null, lastReplyAt: null };

  function state(id, kind) { let s = chats.get(id); if (!s) { s = { id, kind, lines: [], own: [], triggers: [], timer: null, firstAt: 0, running: false, msgsSince: 0, spoke: null, followRun: 0, observe: false }; chats.set(id, s); } return s; }
  const push = (s, l) => { s.lines.push(l); if (s.lines.length > CFG().keep) s.lines.shift(); };
  function limited(person) { const t = now(), a = (rate.get(person) || []).filter(x => t - x < 60000); a.push(t); rate.set(person, a); return a.length > CFG().ratePerMin; }
  function follows(s, person, ev) {
    if (process.env.ARCH_FOLLOWUP === 'off' || s.kind !== 'group' || !s.spoke) return false; const c = CFG();
    if (now() - s.spoke.at > c.followUpMs || s.followRun >= c.maxFollowUps || !s.spoke.persons.has(person)) return false;
    if (ev.mentionedOthers || ev.quotedOther) return false; return true;
  }
  function schedule(s) {
    const c = CFG(), wait = s.kind === 'dm' ? c.dmMs : c.groupMs; if (!s.firstAt) s.firstAt = now();
    clearTimeout(s.timer); const left = Math.max(0, c.capMs - (now() - s.firstAt));
    s.timer = setTimeout(() => turn(s), Math.min(wait, left)); if (s.timer.unref) s.timer.unref();
  }

  // Feed every non-command message of a chat. ev: { chatId, kind, person, name, text, id, key, ts, addressed, mentionedOthers, quotedOther, isOwner }
  function onMessage(ev) {
    const s = state(ev.chatId, ev.kind), c = CFG();
    push(s, { name: ev.name || 'Hunter', text: String(ev.text || '').slice(0, 300), id: ev.id, key: ev.key });
    if (locked() && !ev.isOwner) return;
    if (ev.ts && now() - ev.ts > c.staleMs) { counters.stale++; return; }
    if (s.kind === 'group' && !isOn(ev.chatId)) return;
    const direct = ev.addressed || s.kind === 'dm' || NAME_RE.test(ev.text || '');
    const follow = !direct && follows(s, ev.person, ev);
    if (!direct && !follow) {
      if (s.kind === 'group') { s.msgsSince++; if (c.involvement > 0 && s.msgsSince >= Math.max(3, Math.floor(c.involvement * 0.5))) { s.observe = true; schedule(s); } }
      return;
    }
    s.msgsSince++; if (follow) { s.followRun++; counters.followUps++; } else s.followRun = 0;
    if (limited(ev.person)) { counters.limited++; return; }
    s.triggers.push(ev); s.info = ev; schedule(s);
  }

  function context(s, unprompted, last) {
    const who = info ? info(last) : '';
    const sys = AI.ARCH_SYS + '\n' + FORMAT + '\n' + (who || '') + '\nIn a group you see the recent chat. ' + (unprompted ? 'Nobody spoke to you. Join in ONLY if you have something genuinely funny, sharp or useful to add; otherwise output SILENT.' : 'Someone is talking to you. Answer them; stay silent only if a reply would be pointless.') + '\nCommands people can use: .menu, .hunter, .stats, .dungeons, .fight, .army. Never invent game facts; if unsure, stay in character and keep it vague.';
    const transcript = s.lines.map(l => l.name + ': ' + l.text).join('\n');
    return [{ role: 'system', content: sys }, { role: 'user', content: 'Recent chat (oldest first):\n' + transcript + '\n\n' + (unprompted ? 'Decide whether to say something.' : 'Reply to the last message(s) addressed to you, from ' + (last && last.name ? last.name : 'the hunter') + '.') }];
  }
  async function draft(s, unprompted) {
    const c = CFG(), last = s.triggers[s.triggers.length - 1] || s.info;
    let d = parse(await AI.chat(context(s, unprompted, last), 220), c);
    if (d.action === 'reply' && repeats(d.bubbles, s.own, c.repeatWindow)) {
      const again = parse(await AI.chat(context(s, unprompted, last).concat([{ role: 'user', content: 'Your draft reused wording from your recent messages. Say it differently or output SILENT.' }]), 220), c);
      d = again; if (d.action === 'reply' && repeats(d.bubbles, s.own, c.repeatWindow)) { counters.repeatDropped++; d = { action: 'silent', bubbles: [] }; }
    }
    if (d.action === 'reply' && inLoop(d.bubbles, s.own)) {
      counters.loopBroken++; const own = s.own.splice(0);
      const again = parse(await AI.chat(context(s, unprompted, last).concat([{ role: 'user', content: 'Your last replies were all the same kind of message. Do something different or output SILENT.' }]), 220), c);
      s.own = own; d = again; if (d.action === 'reply' && inLoop(d.bubbles, own)) { counters.repeatDropped++; d = { action: 'silent', bubbles: [] }; }
    }
    return d;
  }
  async function deliver(s, d, last) {
    if (d.action === 'silent' || !d.bubbles.length) { counters.silent++; return false; }
    if (d.action === 'react') { const ok = last && last.key ? await send.react(s.id, d.bubbles[0], last.key) : false; if (ok) { counters.reacts++; s.msgsSince = 0; } else counters.silent++; return ok; }
    const quote = s.kind === 'group' && last && last.key ? last.key : null;
    for (let i = 0; i < d.bubbles.length; i++) { await send.say(s.id, d.bubbles[i], i === 0 ? quote : null, i > 0); s.own.push(d.bubbles[i]); if (s.own.length > 12) s.own.shift(); }
    counters.replies++; status.lastReplyAt = now(); s.msgsSince = 0; push(s, { name: 'Architect', text: d.bubbles.join(' ') }); return true;
  }
  async function turn(s) {
    if (s.running) return; s.running = true; s.firstAt = 0;
    try {
      const triggers = s.triggers.splice(0), last = triggers[triggers.length - 1] || s.info;
      if (!triggers.length) {
        if (!s.observe) return; s.observe = false; const c = CFG();
        const ownAt = s.lastOwnAt || 0; if (now() - ownAt < 3 * 60000) return;
        if (s.msgsSince < Math.round(c.involvement * (0.6 + rand() * 0.7))) return;
        const lastLine = s.lines[s.lines.length - 1]; if (!lastLine || lastLine.name === 'Architect') return;
        const cheap = /\?|solo|dungeon|gate|monarch|shadow|rank|hunter|level|boss|bot|system|arise|sung|jinwoo/i.test(s.lines.slice(-4).map(l => l.text).join(' '));
        if (!cheap && rand() > 0.25) return;
        counters.joinChecks++; if (!AI.enabled()) return;
        const d = await draft(s, true); if (d.action === 'reply') counters.joinReplies++;
        if (await deliver(s, d, { key: lastLine.key, id: lastLine.id, name: lastLine.name })) { s.lastOwnAt = now(); s.spoke = { at: now(), persons: new Set() }; }
        return;
      }
      counters.considered++;
      if (!AI.enabled()) { const say = fallback && fallback(last); if (say) { await send.say(s.id, say, s.kind === 'group' ? last.key : null); s.lastOwnAt = now(); counters.replies++; } return; }
      const d = await draft(s, false);
      if (await deliver(s, d, last)) { s.lastOwnAt = now(); s.spoke = { at: now(), persons: new Set(triggers.map(t => t.person)) }; }
    } catch (e) { counters.errors++; status.lastError = String(e && e.message || e).slice(0, 200); log('[ARCHITECT] conversation failed, staying silent: ' + status.lastError); }
    finally { s.running = false; if (s.triggers.length) schedule(s); }
  }
  return { onMessage, counters, status, parse, repeats, inLoop };
}
module.exports = { create, parse, repeats, inLoop, NAME_RE };
