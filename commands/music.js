'use strict';
// Music queue on top of .play: queue, skip/next, pause/resume auto-advance, volume, shuffle, now playing.
const reg = require('../lib/registry'), db = require('../lib/db'), M = require('../lib/media');
const { execFile } = require('child_process'), fs = require('fs'), path = require('path');
const Q = new Map(); // jid -> { list: [], now: null, paused: false, timer: null, vol: 100 }
const st = jid => { if (!Q.has(jid)) Q.set(jid, { list: [], now: null, paused: false, timer: null, vol: 100 }); return Q.get(jid); };
let curJid = null;
// remember the length of what is being played and apply the chat's volume with ffmpeg
const origSearch = M.ytSearch; M.ytSearch = async function (q) { const v = await origSearch.apply(this, arguments); if (v && curJid) { const s = st(curJid); s.now = { title: v.title, seconds: v.seconds || 0, at: Date.now() }; } return v; };
const origAudio = M.ytAudio; M.ytAudio = async function () {
  const a = await origAudio.apply(this, arguments); const s = curJid && st(curJid);
  if (!a || !a.buf || !s || s.vol === 100) return a;
  const dir = M.tmp ? (typeof M.tmp === 'function' ? M.tmp('vol') : M.tmp) : require('os').tmpdir(), inp = path.join(require('os').tmpdir(), 'v' + Date.now() + '.in'), out = inp + '.mp3';
  try { fs.writeFileSync(inp, a.buf); await new Promise((res, rej) => execFile('ffmpeg', ['-y', '-i', inp, '-filter:a', 'volume=' + (s.vol / 100), '-f', 'mp3', out], { timeout: 60000 }, e => e ? rej(e) : res())); const b = fs.readFileSync(out); return Object.assign({}, a, { buf: b, mime: 'audio/mpeg' }); } catch (e) { return a; } finally { try { fs.unlinkSync(inp); } catch (e) {} try { fs.unlinkSync(out); } catch (e) {} }
};
const playEntry = () => reg.get('play');
function schedule(c, s) {
  clearTimeout(s.timer); if (!s.now || s.paused || !s.list.length) return;
  const wait = Math.min(15 * 60, (s.now.seconds || 180)) * 1000 + 8000;
  s.timer = setTimeout(() => advance(c).catch(() => {}), wait); if (s.timer.unref) s.timer.unref();
}
async function advance(c) {
  const s = st(c.jid); clearTimeout(s.timer); if (s.paused) return; const next = s.list.shift(); if (!next) { s.now = null; return; }
  const ctx = Object.assign({}, c, { full: next, args: next.split(/\s+/), msg: undefined }); curJid = c.jid; s.now = { title: next, seconds: 0, at: Date.now() };
  await c.reply('⏭️ Up next: *' + next + '*').catch(() => {}); await playEntry().fn(ctx); schedule(c, s);
}
// wrap .play so the chat's volume applies and auto-advance starts
setImmediate(() => { const e = playEntry(); if (!e || e.__q) return; const f = e.fn; e.__q = true; e.fn = async function (c) { curJid = c.jid; const s = st(c.jid); const r = await f.apply(this, arguments); s.paused = false; schedule(c, s); return r; }; });
const show = (s) => (s.now ? '🎧 Now: *' + s.now.title + '*\n' : '') + (s.list.length ? s.list.map((t, i) => (i + 1) + '. ' + t).join('\n') : '_Queue is empty_') + '\n🔊 Volume ' + s.vol + '%' + (s.paused ? ' · ⏸️ paused' : '');
reg.add(['queue', 'q'], 'MUSIC', async c => { const s = st(c.jid); if (!c.full) return c.reply('🎶 *Music queue*\n' + show(s)); if (s.list.length >= 25) return c.reply('❌ The queue is full (25).'); s.list.push(c.full.slice(0, 120)); if (!s.now) return advance(c); return c.reply('➕ Queued #' + s.list.length + ': *' + c.full + '*'); }, 'Add a song to the queue', { usage: 'queue <song>' });
reg.add(['next', 'skip'], 'MUSIC', async c => { const s = st(c.jid); if (!s.list.length) return c.reply('❌ Nothing queued. Use .queue <song>'); s.paused = false; return advance(c); }, 'Play the next queued song', { usage: 'skip' });
reg.add(['nowplaying', 'np'], 'MUSIC', c => c.reply('🎶 ' + show(st(c.jid))), 'What is playing and what is queued', { usage: 'nowplaying' });
reg.add(['clearqueue', 'cq'], 'MUSIC', c => { const s = st(c.jid); s.list = []; clearTimeout(s.timer); return c.reply('🧹 Queue cleared.'); }, 'Clear the queue', { usage: 'clearqueue' });
reg.add(['removequeue', 'rq'], 'MUSIC', c => { const s = st(c.jid), i = Number(c.args[0]) - 1, r = s.list[i]; if (!r) return c.reply('❌ Use .removequeue <number>'); s.list.splice(i, 1); return c.reply('➖ Removed *' + r + '*'); }, 'Remove a queued song', { usage: 'removequeue <n>' });
reg.add(['shufflequeue', 'shuffle'], 'MUSIC', c => { const s = st(c.jid); for (let i = s.list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [s.list[i], s.list[j]] = [s.list[j], s.list[i]]; } return c.reply('🔀 Queue shuffled.\n' + show(s)); }, 'Shuffle the queue', { usage: 'shuffle' });
reg.add(['pause'], 'MUSIC', c => { const s = st(c.jid); s.paused = true; clearTimeout(s.timer); return c.reply('⏸️ Queue paused. The next song will not start on its own. Use .resume.'); }, 'Pause the queue auto-advance', { usage: 'pause' });
reg.add(['resume'], 'MUSIC', async c => { const s = st(c.jid); if (!s.paused) return c.reply('▶️ The queue is not paused.'); s.paused = false; if (s.list.length) return advance(c); return c.reply('▶️ Resumed. Queue is empty.'); }, 'Resume the queue', { usage: 'resume' });
reg.add(['volume', 'vol'], 'MUSIC', c => { const s = st(c.jid), n = Number(c.args[0]); if (!(n >= 10 && n <= 300)) return c.reply('🔊 Volume is ' + s.vol + '%. Use .volume 10-300 (applies to the next song).'); s.vol = Math.round(n); return c.reply('🔊 Volume set to ' + s.vol + '% for the next songs in this chat.'); }, 'Set the playback volume (10-300%)', { usage: 'volume <10-300>' });
